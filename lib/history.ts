import "server-only";

import { cacheLife } from "next/cache";
import {
  dedupeBrapi,
  isBrapiRateLimited,
  markBrapiRateLimited,
} from "@/lib/brapi-queue";
import {
  isChartReadySeries,
  prepareCandles,
  type Candle,
} from "@/lib/candles";
import { isE2eBrapiNetworkBlocked, isE2eMockBrapi } from "@/lib/e2e-mock";
import { isValidTicker, normalizeTicker } from "@/lib/ticker";
import { requireUser } from "@/lib/supabase/auth";
import { userCanViewTickerPage } from "@/lib/watchlist";

const E2E_MOCK_CANDLES: Candle[] = [
  {
    time: "2026-12-18",
    open: 19,
    high: 21,
    low: 18.5,
    close: 20,
    volume: 1000,
  },
  {
    time: "2026-12-19",
    open: 20,
    high: 21,
    low: 19.5,
    close: 20.5,
    volume: 1100,
  },
  {
    time: "2026-12-22",
    open: 20.5,
    high: 21,
    low: 20,
    close: 20,
    volume: 900,
  },
];

const BRAPI_HISTORY_URL = "https://brapi.dev/api/v2/stocks/historical";
const REQUEST_TIMEOUT_MS = 8_000;
const historyCacheFills = new Map<string, number>();

export type HistoryResult =
  | { status: "ok"; candles: Candle[] }
  | { status: "unavailable" }
  | { status: "not_in_list" };

type BrapiHistoryPoint = {
  date?: number | string | null;
  open?: number | null;
  high?: number | null;
  low?: number | null;
  close?: number | null;
  volume?: number | null;
};

type BrapiHistoryResponse = {
  results?: Array<{
    requestedSymbol?: string;
    symbol?: string;
    data?: {
      historicalDataPrice?: BrapiHistoryPoint[];
    };
  }>;
};

type CachedHistoryResult =
  | { status: "ok"; candles: Candle[] }
  | { status: "not_found" }
  | { status: "rate_limited" }
  | { status: "unavailable" };

function toSaoPauloDay(value: number | string) {
  const date =
    typeof value === "number"
      ? new Date(value * 1000)
      : new Date(value);

  if (Number.isNaN(date.getTime())) {
    return null;
  }

  return new Intl.DateTimeFormat("en-CA", {
    timeZone: "America/Sao_Paulo",
    year: "numeric",
    month: "2-digit",
    day: "2-digit",
  }).format(date);
}

function readCandle(point: BrapiHistoryPoint): Candle | null {
  if (point.date === null || point.date === undefined) {
    return null;
  }

  const time = toSaoPauloDay(point.date);
  const volume =
    typeof point.volume === "number" && Number.isFinite(point.volume)
      ? point.volume
      : 0;

  if (
    !time ||
    typeof point.open !== "number" ||
    typeof point.high !== "number" ||
    typeof point.low !== "number" ||
    typeof point.close !== "number"
  ) {
    return null;
  }

  return {
    time,
    open: point.open,
    high: point.high,
    low: point.low,
    close: point.close,
    volume,
  };
}

function markHistoryCacheFill(ticker: string) {
  historyCacheFills.set(ticker, (historyCacheFills.get(ticker) ?? 0) + 1);
}

function logHistorySource(ticker: string, fillsBefore: number) {
  const fillsAfter = historyCacheFills.get(ticker) ?? 0;
  const fromCache = fillsAfter === fillsBefore;
  console.info(
    `[histórico] ${ticker}: resposta ${fromCache ? "do cache" : "da brapi"}`,
  );
}

async function requestHistory(ticker: string): Promise<CachedHistoryResult> {
  const token = process.env.BRAPI_TOKEN;

  if (!token) {
    console.error("[brapi] histórico: BRAPI_TOKEN ausente");
    return { status: "unavailable" };
  }

  if (isBrapiRateLimited()) {
    console.info(`[brapi] histórico em cooldown após 429: ${ticker}`);
    return { status: "rate_limited" };
  }

  const url =
    `${BRAPI_HISTORY_URL}?symbols=${encodeURIComponent(ticker)}` +
    "&range=3mo&interval=1d&sortOrder=asc";

  let response: Response;

  try {
    response = await fetch(url, {
      headers: {
        Authorization: `Bearer ${token}`,
      },
      signal: AbortSignal.timeout(REQUEST_TIMEOUT_MS),
    });
  } catch (error) {
    const message = error instanceof Error ? error.message : "erro desconhecido";
    console.error(`[brapi] falha de rede no histórico de ${ticker}: ${message}`);
    return { status: "unavailable" };
  }

  if (response.status === 429) {
    markBrapiRateLimited();
    console.error(`[brapi] histórico 429 para ${ticker}`);
    return { status: "rate_limited" };
  }

  if (response.status === 404) {
    console.error(`[brapi] histórico 404 para ${ticker}`);
    return { status: "not_found" };
  }

  if (!response.ok) {
    console.error(`[brapi] histórico ${response.status} para ${ticker}`);
    return { status: "unavailable" };
  }

  const payload = (await response.json()) as BrapiHistoryResponse;
  const match =
    payload.results?.find((item) => {
      const requested = item.requestedSymbol?.toUpperCase();
      const symbol = item.symbol?.toUpperCase();
      return requested === ticker || symbol === ticker;
    }) ?? payload.results?.[0];

  const rawPoints = match?.data?.historicalDataPrice ?? [];
  const candles = prepareCandles(
    rawPoints
      .map(readCandle)
      .filter((candle): candle is Candle => candle !== null),
  );

  if (!isChartReadySeries(candles)) {
    console.error(`[brapi] histórico inválido ou vazio para ${ticker}`);
    return { status: "unavailable" };
  }

  console.info(`[brapi] histórico: ${ticker} (${candles.length} pregões)`);
  return { status: "ok", candles };
}

async function loadCachedHistory(ticker: string): Promise<CachedHistoryResult> {
  "use cache";

  markHistoryCacheFill(ticker);

  try {
    const result = await dedupeBrapi(`history:${ticker}`, () =>
      requestHistory(ticker),
    );

    if (result.status === "ok") {
      cacheLife("days");
      return result;
    }

    if (result.status === "not_found") {
      cacheLife({
        stale: 3600,
        revalidate: 3600,
        expire: 3601,
      });
      return result;
    }

    if (result.status === "rate_limited") {
      cacheLife({
        stale: 600,
        revalidate: 600,
        expire: 601,
      });
      return result;
    }

    cacheLife({
      stale: 60,
      revalidate: 60,
      expire: 61,
    });
    return result;
  } catch (error) {
    const message = error instanceof Error ? error.message : "erro desconhecido";
    console.error(`[brapi] falha no histórico de ${ticker}: ${message}`);
    cacheLife({
      stale: 60,
      revalidate: 60,
      expire: 61,
    });
    return { status: "unavailable" };
  }
}

export async function getTickerHistory(rawTicker: string): Promise<HistoryResult> {
  await requireUser();

  const ticker = normalizeTicker(rawTicker);

  if (!isValidTicker(ticker)) {
    return { status: "unavailable" };
  }

  const allowed = await userCanViewTickerPage(ticker);

  if (!allowed) {
    return { status: "not_in_list" };
  }

  if (isE2eMockBrapi()) {
    console.info(`[brapi] mock histórico: ${ticker}`);
    return { status: "ok", candles: E2E_MOCK_CANDLES };
  }

  if (isE2eBrapiNetworkBlocked()) {
    console.info(`[brapi] rede bloqueada no e2e: ${ticker}`);
    return { status: "unavailable" };
  }

  const fillsBefore = historyCacheFills.get(ticker) ?? 0;
  const cached = await loadCachedHistory(ticker);
  logHistorySource(ticker, fillsBefore);

  if (cached.status === "ok" && isChartReadySeries(cached.candles)) {
    return cached;
  }

  return { status: "unavailable" };
}
