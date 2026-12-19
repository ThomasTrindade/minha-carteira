import "server-only";

import { getFictionalQuote, type Position } from "@/lib/portfolio";
import { requireUser } from "@/lib/supabase/auth";
import { createClient } from "@/lib/supabase/server";

type PositionRow = {
  id: string;
  ticker: string;
  quantidade: number | string;
  preco_medio: number | string;
};

function toNumber(value: number | string) {
  return typeof value === "number" ? value : Number(value);
}

export async function getUserPositions(): Promise<Position[]> {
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

  return ((data ?? []) as PositionRow[]).map((row) => {
    const averagePrice = toNumber(row.preco_medio);

    return {
      id: row.id,
      ticker: row.ticker,
      quantity: toNumber(row.quantidade),
      averagePrice,
      quote: getFictionalQuote(row.ticker, averagePrice),
    };
  });
}
