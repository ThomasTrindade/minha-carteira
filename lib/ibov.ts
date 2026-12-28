import "server-only";

import {
  E2E_MOCK_IBOV_DAY_CHANGE,
  E2E_MOCK_IBOV_HISTORY,
  E2E_MOCK_IBOV_MARKET_TIME,
  E2E_MOCK_IBOV_POINTS,
  isE2eBrapiNetworkBlocked,
  isE2eMockBrapi,
} from "@/lib/e2e-mock";
import {
  HISTORICO_IBOV_SEGUNDOS,
  IBOV_SYMBOL,
  instanteDoDado,
  origemPeloCabecalhoDate,
  razaoVariacaoIbov,
  revalidateCotacaoIbovSegundos,
  serieFechamentos,
  type PontoFechamento,
} from "@/lib/ibov-regras";

const BRAPI_QUOTE_URL = "https://brapi.dev/api/v2/stocks/quote";
const BRAPI_HISTORY_URL = "https://brapi.dev/api/v2/stocks/historical";
const REQUEST_TIMEOUT_MS = 8_000;

export type IbovQuoteResult =
  | {
      status: "ok";
      points: number;
      dayChange: number | null;
      updatedAt: Date | null;
    }
  | { status: "unavailable" };

export type IbovHistoryResult =
  | { status: "ok"; closes: PontoFechamento[] }
  | { status: "unavailable" };

type BrapiQuoteItem = {
  requestedSymbol?: string;
  symbol?: string;
  regularMarketPrice?: number;
  regularMarketChangePercent?: number;
  regularMarketTime?: string | number;
  data?: {
    regularMarketPrice?: number;
    regularMarketChangePercent?: number;
    regularMarketTime?: string | number;
  };
};

type BrapiQuoteResponse = {
  results?: BrapiQuoteItem[];
};

type BrapiHistoryPoint = {
  date?: number | string | null;
  close?: number | null;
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

function mercadoAoVivoLigado() {
  return process.env.MARKET_LIVE_ENABLED !== "false";
}

function logOrigem(origem: "brapi" | "cache") {
  console.info(`[brapi] mercado: ibov, origem ${origem}`);
}

function logFalha(motivo: string) {
  console.error(`[brapi] mercado: ibov falha ${motivo}`);
}

function sinalCacheApenas() {
  const controller = new AbortController();
  controller.abort();
  return controller.signal;
}

function cabecalhos(token: string) {
  return {
    Authorization: `Bearer ${token}`,
  };
}

function urlCotacao() {
  return `${BRAPI_QUOTE_URL}?symbols=${encodeURIComponent(IBOV_SYMBOL)}`;
}

function urlHistorico() {
  return (
    `${BRAPI_HISTORY_URL}?symbols=${encodeURIComponent(IBOV_SYMBOL)}` +
    "&range=3mo&interval=1d&sortOrder=asc"
  );
}

function escolherResultado<T extends { requestedSymbol?: string; symbol?: string }>(
  results: T[] | undefined,
) {
  return (
    results?.find((item) => {
      const requested = item.requestedSymbol?.toUpperCase();
      const symbol = item.symbol?.toUpperCase();
      return requested === IBOV_SYMBOL || symbol === IBOV_SYMBOL;
    }) ?? results?.[0]
  );
}

function lerPreco(item: BrapiQuoteItem | undefined) {
  const price = item?.data?.regularMarketPrice ?? item?.regularMarketPrice;

  if (typeof price !== "number" || !Number.isFinite(price) || price <= 0) {
    return null;
  }

  return price;
}

function toSaoPauloDay(value: number | string) {
  const date =
    typeof value === "number" ? new Date(value * 1000) : new Date(value);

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

async function fetchIbov(
  url: string,
  token: string,
  revalidate: number | false,
  cacheOnly: boolean,
) {
  return fetch(url, {
    headers: cabecalhos(token),
    cache: "force-cache",
    next: { revalidate },
    signal: cacheOnly ? sinalCacheApenas() : AbortSignal.timeout(REQUEST_TIMEOUT_MS),
  });
}

async function lerCacheIbov(url: string, token: string) {
  try {
    const response = await fetchIbov(url, token, false, true);

    if (!response.ok) {
      return null;
    }

    logOrigem("cache");
    return response;
  } catch {
    return null;
  }
}

function parseCotacao(
  payload: BrapiQuoteResponse,
  dateHeader: string | null,
): IbovQuoteResult {
  const match = escolherResultado(payload.results);
  const points = lerPreco(match);

  if (points === null) {
    return { status: "unavailable" };
  }

  const rawChange =
    match?.data?.regularMarketChangePercent ?? match?.regularMarketChangePercent;
  const rawTime = match?.data?.regularMarketTime ?? match?.regularMarketTime;

  return {
    status: "ok",
    points,
    dayChange: razaoVariacaoIbov(rawChange),
    updatedAt: instanteDoDado(rawTime, dateHeader),
  };
}

function parseHistorico(payload: BrapiHistoryResponse): IbovHistoryResult {
  const match = escolherResultado(payload.results);
  const rawPoints = match?.data?.historicalDataPrice ?? [];
  const closes = serieFechamentos(
    rawPoints.flatMap((point) => {
      if (point.date === null || point.date === undefined) {
        return [];
      }

      const date = toSaoPauloDay(point.date);

      if (!date || typeof point.close !== "number") {
        return [];
      }

      return [{ date, close: point.close }];
    }),
  );

  if (closes.length === 0) {
    return { status: "unavailable" };
  }

  return { status: "ok", closes };
}

async function cotacaoDoCache(token: string): Promise<IbovQuoteResult> {
  const cached = await lerCacheIbov(urlCotacao(), token);

  if (!cached) {
    return { status: "unavailable" };
  }

  try {
    return parseCotacao(
      (await cached.json()) as BrapiQuoteResponse,
      cached.headers.get("date"),
    );
  } catch {
    return { status: "unavailable" };
  }
}

async function historicoDoCache(token: string): Promise<IbovHistoryResult> {
  const cached = await lerCacheIbov(urlHistorico(), token);

  if (!cached) {
    return { status: "unavailable" };
  }

  try {
    return parseHistorico((await cached.json()) as BrapiHistoryResponse);
  } catch {
    return { status: "unavailable" };
  }
}

export async function getIbovQuote(): Promise<IbovQuoteResult> {
  if (isE2eMockBrapi()) {
    logOrigem("cache");
    return {
      status: "ok",
      points: E2E_MOCK_IBOV_POINTS,
      dayChange: E2E_MOCK_IBOV_DAY_CHANGE,
      updatedAt: instanteDoDado(E2E_MOCK_IBOV_MARKET_TIME, null),
    };
  }

  if (isE2eBrapiNetworkBlocked()) {
    console.info("[brapi] mercado: ibov, rede bloqueada no e2e");
    return { status: "unavailable" };
  }

  const token = process.env.BRAPI_TOKEN;

  if (!token) {
    logFalha("BRAPI_TOKEN ausente");
    return { status: "unavailable" };
  }

  if (!mercadoAoVivoLigado()) {
    return cotacaoDoCache(token);
  }

  try {
    const response = await fetchIbov(
      urlCotacao(),
      token,
      revalidateCotacaoIbovSegundos(new Date()),
      false,
    );

    if (response.status === 429 || response.status === 404 || !response.ok) {
      logFalha(String(response.status));
      return cotacaoDoCache(token);
    }

    const parsed = parseCotacao(
      (await response.json()) as BrapiQuoteResponse,
      response.headers.get("date"),
    );

    if (parsed.status !== "ok") {
      logFalha("cotação inválida");
      return cotacaoDoCache(token);
    }

    logOrigem(origemPeloCabecalhoDate(response.headers.get("date"), Date.now()));
    return parsed;
  } catch (error) {
    const message = error instanceof Error ? error.message : "erro desconhecido";
    logFalha(message);
    return cotacaoDoCache(token);
  }
}

export async function getIbovHistory(): Promise<IbovHistoryResult> {
  if (isE2eMockBrapi()) {
    logOrigem("cache");
    return {
      status: "ok",
      closes: E2E_MOCK_IBOV_HISTORY.map((ponto) => ({
        date: ponto.date,
        close: ponto.close,
      })),
    };
  }

  if (isE2eBrapiNetworkBlocked()) {
    console.info("[brapi] mercado: ibov, rede bloqueada no e2e");
    return { status: "unavailable" };
  }

  const token = process.env.BRAPI_TOKEN;

  if (!token) {
    logFalha("BRAPI_TOKEN ausente");
    return { status: "unavailable" };
  }

  if (!mercadoAoVivoLigado()) {
    return historicoDoCache(token);
  }

  try {
    const response = await fetchIbov(
      urlHistorico(),
      token,
      HISTORICO_IBOV_SEGUNDOS,
      false,
    );

    if (response.status === 429 || response.status === 404 || !response.ok) {
      logFalha(String(response.status));
      return historicoDoCache(token);
    }

    const parsed = parseHistorico((await response.json()) as BrapiHistoryResponse);

    if (parsed.status !== "ok") {
      logFalha("histórico inválido");
      return historicoDoCache(token);
    }

    logOrigem(origemPeloCabecalhoDate(response.headers.get("date"), Date.now()));
    return parsed;
  } catch (error) {
    const message = error instanceof Error ? error.message : "erro desconhecido";
    logFalha(message);
    return historicoDoCache(token);
  }
}
