import "server-only";

import {
  applyQuotesToMarketList,
  getDailyVariation,
  mergeMarketList,
  resolveSelectedTicker,
  uniqueMarketTickers,
  type MarketListItem,
} from "@/lib/market-list";
import { getUserPositionRecordsWithStatus } from "@/lib/positions";
import { getQuotes } from "@/lib/quotes";
import { getUserWatchlist } from "@/lib/watchlist";
import { getTickerHistory } from "@/lib/history";
import type { Candle } from "@/lib/candles";

export type MarketScreen = {
  items: MarketListItem[];
  selectedTicker: string | null;
  selectedItem: MarketListItem | null;
  quotesFallback: boolean;
  watchlistUnavailable: boolean;
  operacoesUnavailable: boolean;
  history:
    | { status: "ok"; candles: Candle[] }
    | { status: "unavailable" }
    | { status: "not_in_list" }
    | { status: "idle" };
  dailyVariation: number | null;
};

export async function getMarketScreen(
  rawTicker: string | string[] | undefined,
): Promise<MarketScreen> {
  const { records: positions, unavailable: operacoesUnavailable } =
    await getUserPositionRecordsWithStatus();
  const watchlist = await getUserWatchlist();
  const merged = mergeMarketList(positions, watchlist.items);
  const tickers = uniqueMarketTickers(merged);

  let quotes: Record<string, number> = {};
  let failedTickers = tickers;

  if (tickers.length > 0) {
    try {
      const result = await getQuotes(tickers);
      quotes = result.quotes;
      failedTickers = result.failedTickers;
    } catch (error) {
      const message =
        error instanceof Error ? error.message : "erro desconhecido";
      console.error(`[brapi] falha ao carregar cotações: ${message}`);
    }
  } else {
    failedTickers = [];
  }

  const items = applyQuotesToMarketList(merged, quotes, failedTickers);
  const selectedTicker = resolveSelectedTicker(tickers, rawTicker);
  const selectedItem =
    items.find((item) => item.ticker === selectedTicker) ?? null;

  if (!selectedTicker) {
    return {
      items,
      selectedTicker,
      selectedItem,
      quotesFallback: false,
      watchlistUnavailable: watchlist.unavailable,
      operacoesUnavailable,
      history: { status: "idle" },
      dailyVariation: null,
    };
  }

  const history = await getTickerHistory(selectedTicker);
  const dailyVariation =
    history.status === "ok" ? getDailyVariation(history.candles) : null;

  return {
    items,
    selectedTicker,
    selectedItem,
    quotesFallback: items.some((item) => item.quote === null),
    watchlistUnavailable: watchlist.unavailable,
    operacoesUnavailable,
    history:
      history.status === "ok"
        ? history
        : history.status === "not_in_list"
          ? { status: "not_in_list" }
          : { status: "unavailable" },
    dailyVariation,
  };
}
