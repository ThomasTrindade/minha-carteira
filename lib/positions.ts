import "server-only";

import { calcularCarteira, OperacaoSaldoError } from "@/lib/operacoes";
import { getUserOperacoes } from "@/lib/operacoes-db";
import type { Position } from "@/lib/portfolio";
import { getQuotes } from "@/lib/quotes";
import { requireUser } from "@/lib/supabase/auth";
import { createClient } from "@/lib/supabase/server";

export type UserPortfolio = {
  positions: Position[];
  quotesFallback: boolean;
  realizedResult: number;
  operacoesUnavailable: boolean;
};

export type PositionRecord = {
  id: string;
  ticker: string;
  quantity: number;
  averagePrice: number;
};

type PositionRow = {
  id: string;
  ticker: string;
  quantidade: number | string;
  preco_medio: number | string;
};

function toNumber(value: number | string) {
  return typeof value === "number" ? value : Number(value);
}

async function getPosicoesLegadas(): Promise<PositionRecord[]> {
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
    id: row.ticker.trim().toUpperCase(),
    ticker: row.ticker.trim().toUpperCase(),
    quantity: toNumber(row.quantidade),
    averagePrice: toNumber(row.preco_medio),
  }));
}

async function getCarteiraCalculada() {
  const { operacoes, unavailable } = await getUserOperacoes();

  if (unavailable) {
    const posicoes = await getPosicoesLegadas();
    return {
      posicoes: posicoes.map((posicao) => ({
        ticker: posicao.ticker,
        quantity: posicao.quantity,
        averagePrice: posicao.averagePrice,
      })),
      realizado: 0,
      unavailable: true,
    };
  }

  try {
    const carteira = calcularCarteira(operacoes);
    return { ...carteira, unavailable: false };
  } catch (error) {
    if (error instanceof OperacaoSaldoError) {
      console.error("Histórico inconsistente:", error.ticker);
      throw new Error("Não foi possível carregar as posições.");
    }

    throw error;
  }
}

export async function getUserPositionRecords(): Promise<PositionRecord[]> {
  const { records } = await getUserPositionRecordsWithStatus();
  return records;
}

export async function getUserPositionRecordsWithStatus(): Promise<{
  records: PositionRecord[];
  unavailable: boolean;
}> {
  const { posicoes, unavailable } = await getCarteiraCalculada();

  return {
    records: posicoes.map((posicao) => ({
      id: posicao.ticker,
      ticker: posicao.ticker,
      quantity: posicao.quantity,
      averagePrice: posicao.averagePrice,
    })),
    unavailable,
  };
}

export async function userHasTicker(ticker: string): Promise<boolean> {
  const records = await getUserPositionRecords();
  return records.some((record) => record.ticker === ticker);
}

export async function getUserPositions(): Promise<UserPortfolio> {
  const { posicoes, realizado, unavailable } = await getCarteiraCalculada();
  const records = posicoes.map((posicao) => ({
    id: posicao.ticker,
    ticker: posicao.ticker,
    quantity: posicao.quantity,
    averagePrice: posicao.averagePrice,
  }));

  if (records.length === 0) {
    return {
      positions: [],
      quotesFallback: false,
      realizedResult: realizado,
      operacoesUnavailable: unavailable,
    };
  }

  let quotes: Record<string, number> = {};
  let dayChanges: Record<string, number | null> = {};
  let failedTickers = records.map((row) => row.ticker.trim().toUpperCase());

  try {
    const result = await getQuotes(records.map((row) => row.ticker));
    quotes = result.quotes;
    dayChanges = result.dayChanges;
    failedTickers = result.failedTickers;
  } catch (error) {
    const message = error instanceof Error ? error.message : "erro desconhecido";
    console.error(`[brapi] falha ao carregar cotações: ${message}`);
  }

  const failed = new Set(failedTickers);

  const positions = records.map((row) => {
    const ticker = row.ticker;
    const liveQuote = quotes[ticker];
    const quote =
      failed.has(ticker) || liveQuote === undefined ? null : liveQuote;
    const liveDayChange = dayChanges[ticker];
    const dayChange =
      quote === null || liveDayChange === undefined ? null : liveDayChange;

    return {
      id: row.id,
      ticker: row.ticker,
      quantity: row.quantity,
      averagePrice: row.averagePrice,
      quote,
      dayChange,
    };
  });

  return {
    positions,
    quotesFallback: positions.some((position) => {
      const ticker = position.ticker.trim().toUpperCase();
      return failed.has(ticker) || quotes[ticker] === undefined;
    }),
    realizedResult: realizado,
    operacoesUnavailable: unavailable,
  };
}
