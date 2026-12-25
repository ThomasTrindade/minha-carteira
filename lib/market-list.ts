import type { Candle } from "./candles";
import { isValidTicker, normalizeTicker } from "./ticker";

export const WATCHLIST_LIMIT = 10;

export type MarketPositionSource = {
  ticker: string;
  quantity: number;
  averagePrice: number;
};

export type MarketWatchlistSource = {
  id: string;
  ticker: string;
};

export type MarketListItem = {
  ticker: string;
  inPortfolio: boolean;
  inWatchlist: boolean;
  watchlistId: string | null;
  quantity: number | null;
  averagePrice: number | null;
  quote: number | null;
};

export function isWatchlistSchemaError(
  code: string | undefined,
  message: string | undefined,
) {
  if (code === "42P01" || code === "42501" || code === "PGRST205") {
    return true;
  }

  const text = message?.toLowerCase() ?? "";
  return text.includes("watchlist") && text.includes("does not exist");
}

export function mergeMarketList(
  positions: MarketPositionSource[],
  watchlist: MarketWatchlistSource[],
): MarketListItem[] {
  const items = new Map<string, MarketListItem>();

  for (const position of positions) {
    const ticker = normalizeTicker(position.ticker);

    if (!isValidTicker(ticker) || items.has(ticker)) {
      continue;
    }

    items.set(ticker, {
      ticker,
      inPortfolio: true,
      inWatchlist: false,
      watchlistId: null,
      quantity: position.quantity,
      averagePrice: position.averagePrice,
      quote: null,
    });
  }

  const watchOnly: MarketListItem[] = [];

  for (const entry of watchlist) {
    const ticker = normalizeTicker(entry.ticker);

    if (!isValidTicker(ticker)) {
      continue;
    }

    const current = items.get(ticker);

    if (current) {
      current.inWatchlist = true;
      current.watchlistId = entry.id;
      continue;
    }

    if (watchOnly.some((item) => item.ticker === ticker)) {
      continue;
    }

    watchOnly.push({
      ticker,
      inPortfolio: false,
      inWatchlist: true,
      watchlistId: entry.id,
      quantity: null,
      averagePrice: null,
      quote: null,
    });
  }

  const portfolioItems = [...items.values()].sort((left, right) =>
    left.ticker.localeCompare(right.ticker),
  );
  watchOnly.sort((left, right) => left.ticker.localeCompare(right.ticker));

  return [...portfolioItems, ...watchOnly];
}

export function uniqueMarketTickers(items: MarketListItem[]) {
  const seen = new Set<string>();
  const tickers: string[] = [];

  for (const item of items) {
    if (seen.has(item.ticker)) {
      continue;
    }

    seen.add(item.ticker);
    tickers.push(item.ticker);
  }

  return tickers;
}

export function applyQuotesToMarketList(
  items: MarketListItem[],
  quotes: Record<string, number>,
  failedTickers: string[],
): MarketListItem[] {
  const failed = new Set(failedTickers);

  return items.map((item) => {
    const liveQuote = quotes[item.ticker];
    const quote =
      failed.has(item.ticker) || liveQuote === undefined ? null : liveQuote;

    return { ...item, quote };
  });
}

export function resolveSelectedTicker(
  tickers: string[],
  rawTicker: string | string[] | undefined,
) {
  if (tickers.length === 0) {
    return null;
  }

  const requested = Array.isArray(rawTicker) ? rawTicker[0] : rawTicker;
  const normalized = requested ? normalizeTicker(requested) : "";

  if (normalized && tickers.includes(normalized)) {
    return normalized;
  }

  return tickers[0] ?? null;
}

export function getDailyVariation(candles: Candle[]) {
  if (candles.length < 2) {
    return null;
  }

  const previous = candles[candles.length - 2]?.close;
  const last = candles[candles.length - 1]?.close;

  if (
    previous === undefined ||
    last === undefined ||
    !Number.isFinite(previous) ||
    !Number.isFinite(last) ||
    previous === 0
  ) {
    return null;
  }

  return (last - previous) / previous;
}
