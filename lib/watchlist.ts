import "server-only";

import { isWatchlistSchemaError } from "@/lib/market-list";
import { getTickersListaMercadoEmCache } from "@/lib/mercado-lista";
import { podeAbrirPaginaAtivo } from "@/lib/mercado-lista-regras";
import { userHasTicker } from "@/lib/positions";
import { requireUser } from "@/lib/supabase/auth";
import { createClient } from "@/lib/supabase/server";

export type WatchlistItem = {
  id: string;
  ticker: string;
};

export type UserWatchlist = {
  items: WatchlistItem[];
  unavailable: boolean;
};

type WatchlistRow = {
  id: string;
  ticker: string;
};

export async function getUserWatchlist(): Promise<UserWatchlist> {
  const claims = await requireUser();
  const userId = claims.sub;

  if (!userId) {
    return { items: [], unavailable: false };
  }

  const supabase = await createClient();
  const { data, error } = await supabase
    .from("watchlist")
    .select("id, ticker")
    .eq("user_id", userId)
    .order("ticker", { ascending: true });

  if (error) {
    if (isWatchlistSchemaError(error.code, error.message)) {
      console.info(
        "Watchlist indisponível: rode o SQL de supabase/schema.sql no SQL Editor.",
      );
      return { items: [], unavailable: true };
    }

    console.error("Falha ao carregar watchlist:", error.code, error.message);
    throw new Error("Não foi possível carregar a watchlist.");
  }

  const items = ((data ?? []) as WatchlistRow[]).map((row) => ({
    id: row.id,
    ticker: row.ticker.trim().toUpperCase(),
  }));

  return { items, unavailable: false };
}

export async function userHasWatchlistTicker(ticker: string): Promise<boolean> {
  const claims = await requireUser();
  const userId = claims.sub;

  if (!userId) {
    return false;
  }

  const supabase = await createClient();
  const { data, error } = await supabase
    .from("watchlist")
    .select("id")
    .eq("ticker", ticker)
    .eq("user_id", userId)
    .maybeSingle();

  if (error) {
    if (isWatchlistSchemaError(error.code, error.message)) {
      return false;
    }

    console.error("Falha ao consultar watchlist:", error.code, error.message);
    throw new Error("Não foi possível carregar a watchlist.");
  }

  return data !== null;
}

export async function userCanAccessTicker(ticker: string): Promise<boolean> {
  if (await userHasTicker(ticker)) {
    return true;
  }

  return userHasWatchlistTicker(ticker);
}

export async function userCanViewTickerPage(ticker: string): Promise<boolean> {
  const naCarteira = await userHasTicker(ticker);
  const naWatchlist = naCarteira ? false : await userHasWatchlistTicker(ticker);
  const tickersListaEmCache =
    naCarteira || naWatchlist ? null : await getTickersListaMercadoEmCache();

  return podeAbrirPaginaAtivo({
    ticker,
    naCarteira,
    naWatchlist,
    tickersListaEmCache,
  });
}
