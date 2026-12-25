import "server-only";

import type { Position } from "@/lib/portfolio";
import { getQuotes } from "@/lib/quotes";
import { requireUser } from "@/lib/supabase/auth";
import { createClient } from "@/lib/supabase/server";

type PositionRow = {
  id: string;
  ticker: string;
  quantidade: number | string;
  preco_medio: number | string;
};

export type UserPortfolio = {
  positions: Position[];
  quotesFallback: boolean;
};

function toNumber(value: number | string) {
  return typeof value === "number" ? value : Number(value);
}

export type PositionRecord = {
  id: string;
  ticker: string;
  quantity: number;
  averagePrice: number;
};

export async function getUserPositionRecords(): Promise<PositionRecord[]> {
  const claims = await requireUser();
  const userId = claims.sub;

  if (!userId) {
    return [];
  }

  const supabase = await createClient();
  const { data, error } = await supabase
    .from("posicoes")
    .select("id, ticker, quantidade, preco_medio")
    .eq("user_id", userId)
    .order("ticker", { ascending: true });

  if (error) {
    console.error("Falha ao carregar posições:", error.code, error.message);
    throw new Error("Não foi possível carregar as posições.");
  }

  return ((data ?? []) as PositionRow[]).map((row) => ({
    id: row.id,
    ticker: row.ticker.trim().toUpperCase(),
    quantity: toNumber(row.quantidade),
    averagePrice: toNumber(row.preco_medio),
  }));
}

export async function userHasTicker(ticker: string): Promise<boolean> {
  const claims = await requireUser();
  const userId = claims.sub;

  if (!userId) {
    return false;
  }

  const supabase = await createClient();
  const { data, error } = await supabase
    .from("posicoes")
    .select("id")
    .eq("ticker", ticker)
    .eq("user_id", userId)
    .maybeSingle();

  if (error) {
    console.error("Falha ao consultar posição:", error.code, error.message);
    throw new Error("Não foi possível carregar as posições.");
  }

  return data !== null;
}

export async function getUserPositions(): Promise<UserPortfolio> {
  const records = await getUserPositionRecords();

  if (records.length === 0) {
    return { positions: [], quotesFallback: false };
  }

  const rows = records;

  let quotes: Record<string, number> = {};
  let failedTickers = rows.map((row) => row.ticker.trim().toUpperCase());

  try {
    const result = await getQuotes(rows.map((row) => row.ticker));
    quotes = result.quotes;
    failedTickers = result.failedTickers;
  } catch (error) {
    const message = error instanceof Error ? error.message : "erro desconhecido";
    console.error(`[brapi] falha ao carregar cotações: ${message}`);
  }

  const failed = new Set(failedTickers);

  const positions = rows.map((row) => {
    const ticker = row.ticker;
    const liveQuote = quotes[ticker];
    const quote =
      failed.has(ticker) || liveQuote === undefined ? null : liveQuote;

    return {
      id: row.id,
      ticker: row.ticker,
      quantity: row.quantity,
      averagePrice: row.averagePrice,
      quote,
    };
  });

  return {
    positions,
    quotesFallback: positions.some((position) => {
      const ticker = position.ticker.trim().toUpperCase();
      return failed.has(ticker) || quotes[ticker] === undefined;
    }),
  };
}
