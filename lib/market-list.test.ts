import { describe, expect, it } from "vitest";
import {
  applyQuotesToMarketList,
  getDailyVariation,
  isWatchlistSchemaError,
  mergeMarketList,
  resolveSelectedTicker,
  uniqueMarketTickers,
} from "./market-list";

describe("mergeMarketList", () => {
  it("keeps portfolio tickers first and does not duplicate a watched position", () => {
    const items = mergeMarketList(
      [
        { ticker: "vale3", quantity: 10, averagePrice: 60 },
        { ticker: "PETR4", quantity: 5, averagePrice: 30 },
      ],
      [
        { id: "w1", ticker: "WEGE3" },
        { id: "w2", ticker: "PETR4" },
      ],
    );

    expect(items.map((item) => item.ticker)).toEqual([
      "PETR4",
      "VALE3",
      "WEGE3",
    ]);
    expect(items[0]).toMatchObject({
      inPortfolio: true,
      inWatchlist: true,
      watchlistId: "w2",
      quantity: 5,
    });
    expect(items[2]).toMatchObject({
      inPortfolio: false,
      inWatchlist: true,
      quantity: null,
    });
  });
});

describe("uniqueMarketTickers", () => {
  it("returns each ticker once for a single quote pass", () => {
    const items = mergeMarketList(
      [{ ticker: "PETR4", quantity: 1, averagePrice: 10 }],
      [
        { id: "w1", ticker: "PETR4" },
        { id: "w2", ticker: "BOVA11" },
      ],
    );

    expect(uniqueMarketTickers(items)).toEqual(["PETR4", "BOVA11"]);
  });
});

describe("applyQuotesToMarketList", () => {
  it("marks missing quotes as null", () => {
    const items = mergeMarketList(
      [{ ticker: "PETR4", quantity: 1, averagePrice: 10 }],
      [{ id: "w1", ticker: "VALE3" }],
    );

    expect(
      applyQuotesToMarketList(items, { PETR4: 32.5 }, ["VALE3"]).map(
        (item) => item.quote,
      ),
    ).toEqual([32.5, null]);
  });
});

describe("resolveSelectedTicker", () => {
  it("falls back to the first ticker when the query is missing or unknown", () => {
    expect(resolveSelectedTicker(["PETR4", "VALE3"], undefined)).toBe("PETR4");
    expect(resolveSelectedTicker(["PETR4", "VALE3"], "wege3")).toBe("PETR4");
    expect(resolveSelectedTicker(["PETR4", "VALE3"], "vale3")).toBe("VALE3");
    expect(resolveSelectedTicker([], "PETR4")).toBeNull();
  });
});

describe("getDailyVariation", () => {
  it("uses the last two closes", () => {
    expect(
      getDailyVariation([
        {
          time: "2026-12-22",
          open: 10,
          high: 11,
          low: 9,
          close: 10,
          volume: 1,
        },
        {
          time: "2026-12-23",
          open: 10,
          high: 12,
          low: 10,
          close: 11,
          volume: 1,
        },
      ]),
    ).toBeCloseTo(0.1);
  });
});

describe("isWatchlistSchemaError", () => {
  it("detects a missing table or grant", () => {
    expect(isWatchlistSchemaError("42P01", "relation does not exist")).toBe(
      true,
    );
    expect(isWatchlistSchemaError("42501", "permission denied")).toBe(true);
    expect(isWatchlistSchemaError("PGRST205", "Could not find the table")).toBe(
      true,
    );
    expect(isWatchlistSchemaError("23505", "duplicate")).toBe(false);
  });
});
