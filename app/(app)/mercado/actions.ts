"use server";

import { revalidatePath } from "next/cache";
import {
  isWatchlistSchemaError,
  WATCHLIST_LIMIT,
} from "@/lib/market-list";
import { requireUser } from "@/lib/supabase/auth";
import { createClient } from "@/lib/supabase/server";
import { isValidTicker, normalizeTicker } from "@/lib/ticker";

export type WatchlistFormState = {
  error?: string;
  ticker?: string;
};

const UUID_PATTERN =
  /^[0-9a-f]{8}-[0-9a-f]{4}-[1-8][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i;

function readText(formData: FormData, key: string) {
  return String(formData.get(key) ?? "").trim();
}

function revalidateMarket(ticker?: string) {
  revalidatePath("/mercado");

  if (ticker) {
    revalidatePath(`/ativo/${ticker}`);
  }
}

function watchlistWriteError(
  code: string | undefined,
  message: string | undefined,
  ticker: string,
): WatchlistFormState {
  if (isWatchlistSchemaError(code, message)) {
    return {
      error:
        "A watchlist ainda não está no banco. Rode o SQL de supabase/schema.sql no SQL Editor.",
      ticker,
    };
  }

  if (code === "23505") {
    return { error: "Já está na lista.", ticker };
  }

  if (code === "P0001" || message?.includes("watchlist_limit")) {
    return { error: "Máximo de 10 ativos.", ticker };
  }

  return { error: "Não foi possível atualizar a watchlist.", ticker };
}

export async function addToWatchlist(
  _previousState: WatchlistFormState,
  formData: FormData,
): Promise<WatchlistFormState> {
  const claims = await requireUser();
  const ticker = normalizeTicker(readText(formData, "ticker"));

  if (!claims.sub) {
    return { error: "Sessão inválida. Entre de novo." };
  }

  if (!isValidTicker(ticker)) {
    return {
      error: "Informe um ticker válido, como PETR4 ou BOVA11.",
      ticker,
    };
  }

  const supabase = await createClient();
  const { count, error: countError } = await supabase
    .from("watchlist")
    .select("id", { count: "exact", head: true })
    .eq("user_id", claims.sub);

  if (countError) {
    return watchlistWriteError(countError.code, countError.message, ticker);
  }

  if ((count ?? 0) >= WATCHLIST_LIMIT) {
    return { error: "Máximo de 10 ativos.", ticker };
  }

  const { error } = await supabase.from("watchlist").insert({ ticker });

  if (error) {
    return watchlistWriteError(error.code, error.message, ticker);
  }

  revalidateMarket(ticker);
  return {};
}

export async function removeFromWatchlist(formData: FormData) {
  const claims = await requireUser();
  const id = readText(formData, "id");
  const ticker = normalizeTicker(readText(formData, "ticker"));

  if (!claims.sub || !UUID_PATTERN.test(id)) {
    return;
  }

  const supabase = await createClient();
  const { error } = await supabase
    .from("watchlist")
    .delete()
    .eq("id", id)
    .eq("user_id", claims.sub);

  if (error) {
    console.error("Falha ao remover da watchlist:", error.code, error.message);
    return;
  }

  revalidateMarket(isValidTicker(ticker) ? ticker : undefined);
}
