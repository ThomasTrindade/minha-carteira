import "server-only";

import {
  dedupeBrapi,
  isBrapiRateLimited,
  markBrapiRateLimited,
} from "@/lib/brapi-queue";
import {
  E2E_MOCK_QUOTE,
  E2E_MOCK_TICKER,
  isE2eBrapiNetworkBlocked,
  isE2eMockBrapi,
} from "@/lib/e2e-mock";

const BRAPI_QUOTE_URL = "https://brapi.dev/api/v2/stocks/quote";
const REQUEST_TIMEOUT_MS = 8_000;
const QUOTE_REVALIDATE_SECONDS = 1800;

export type QuotesResult = {
  quotes: Record<string, number>;
  failedTickers: string[];
  requestCount: number;
};

type BrapiQuoteItem = {
  requestedSymbol?: string;
  symbol?: string;
  regularMarketPrice?: number;
  data?: {
    regularMarketPrice?: number;
  };
};

type BrapiQuoteResponse = {
  results?: BrapiQuoteItem[];
};

function uniqueTickers(tickers: string[]) {
  const seen = new Set<string>();
  const unique: string[] = [];

  for (const raw of tickers) {
    const ticker = raw.trim().toUpperCase();

    if (!ticker || seen.has(ticker)) {
      continue;
    }

    seen.add(ticker);
    unique.push(ticker);
  }

  return unique;
}

function readPrice(item: BrapiQuoteItem | undefined) {
  const price = item?.data?.regularMarketPrice ?? item?.regularMarketPrice;

  if (typeof price !== "number" || !Number.isFinite(price) || price <= 0) {
    return null;
  }

  return price;
}

async function requestQuote(ticker: string): Promise<number> {
  const token = process.env.BRAPI_TOKEN;

  if (!token) {
    throw new Error("BRAPI_TOKEN ausente");
  }

  if (isBrapiRateLimited()) {
    throw new Error(`brapi 429 em cooldown para ${ticker}`);
  }

  const url = `${BRAPI_QUOTE_URL}?symbols=${encodeURIComponent(ticker)}`;
  const response = await fetch(url, {
    headers: {
      Authorization: `Bearer ${token}`,
    },
    signal: AbortSignal.timeout(REQUEST_TIMEOUT_MS),
    next: { revalidate: QUOTE_REVALIDATE_SECONDS },
  });

  if (response.status === 429) {
    markBrapiRateLimited();
    throw new Error(`brapi 429 para ${ticker}`);
  }

  if (!response.ok) {
    throw new Error(`brapi ${response.status} para ${ticker}`);
  }

  const payload = (await response.json()) as BrapiQuoteResponse;
  const match =
    payload.results?.find((item) => {
      const requested = item.requestedSymbol?.toUpperCase();
      const symbol = item.symbol?.toUpperCase();
      return requested === ticker || symbol === ticker;
    }) ?? payload.results?.[0];

  const price = readPrice(match);

  if (price === null) {
    throw new Error(`cotação indisponível para ${ticker}`);
  }

  return price;
}

function mockQuotePrice(ticker: string) {
  return ticker === E2E_MOCK_TICKER ? E2E_MOCK_QUOTE : 10;
}

async function loadQuotes(tickers: string[]): Promise<QuotesResult> {
  const unique = uniqueTickers(tickers);
  const quotes: Record<string, number> = {};
  const failedTickers: string[] = [];

  if (unique.length === 0) {
    console.info("[brapi] 0 ticker(s) nesta carga");
    return { quotes, failedTickers, requestCount: 0 };
  }

  if (isE2eMockBrapi()) {
    for (const ticker of unique) {
      quotes[ticker] = mockQuotePrice(ticker);
    }

    console.info(`[brapi] mock: ${unique.length} ticker(s) nesta carga`);
    return { quotes, failedTickers, requestCount: 0 };
  }

  if (isE2eBrapiNetworkBlocked()) {
    console.info("[brapi] rede bloqueada no e2e");
    return {
      quotes,
      failedTickers: unique,
      requestCount: 0,
    };
  }

  if (!process.env.BRAPI_TOKEN) {
    console.info("[brapi] 0 ticker(s) nesta carga");
    return {
      quotes,
      failedTickers: unique,
      requestCount: 0,
    };
  }

  for (const ticker of unique) {
    try {
      quotes[ticker] = await dedupeBrapi(`quote:${ticker}`, () =>
        requestQuote(ticker),
      );
      console.info(`[brapi] cotação: ${ticker}`);
    } catch (error) {
      const message = error instanceof Error ? error.message : "erro desconhecido";
      console.error(`[brapi] falha em ${ticker}: ${message}`);
      failedTickers.push(ticker);
    }
  }

  const requestCount = unique.length;
  console.info(`[brapi] ${requestCount} ticker(s) nesta carga`);

  return { quotes, failedTickers, requestCount };
}

export async function getQuotes(tickers: string[]): Promise<QuotesResult> {
  return loadQuotes(tickers);
}
