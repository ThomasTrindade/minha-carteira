import "server-only";

import {
  isOperacaoTipo,
  isOperacoesSchemaError,
  type Operacao,
} from "@/lib/operacoes";
import { requireUser } from "@/lib/supabase/auth";
import { createClient } from "@/lib/supabase/server";

type OperacaoRow = {
  id: string;
  ticker: string;
  tipo: string;
  quantidade: number | string;
  preco: number | string;
  data: string;
  created_at: string;
};

export type UserOperacoes = {
  operacoes: Operacao[];
  unavailable: boolean;
};

function toNumber(value: number | string) {
  return typeof value === "number" ? value : Number(value);
}

function mapOperacao(row: OperacaoRow): Operacao | null {
  const tipo = row.tipo.trim().toLowerCase();

  if (!isOperacaoTipo(tipo)) {
    return null;
  }

  return {
    id: row.id,
    ticker: row.ticker.trim().toUpperCase(),
    tipo,
    quantidade: toNumber(row.quantidade),
    preco: toNumber(row.preco),
    data: row.data,
    createdAt: row.created_at,
  };
}

export async function getUserOperacoes(ticker?: string): Promise<UserOperacoes> {
  const claims = await requireUser();
  const userId = claims.sub;

  if (!userId) {
    return { operacoes: [], unavailable: false };
  }

  const supabase = await createClient();
  let query = supabase
    .from("operacoes")
    .select("id, ticker, tipo, quantidade, preco, data, created_at")
    .eq("user_id", userId)
    .order("data", { ascending: false })
    .order("created_at", { ascending: false })
    .order("id", { ascending: false });

  if (ticker) {
    query = query.eq("ticker", ticker);
  }

  const { data, error } = await query;

  if (error) {
    if (isOperacoesSchemaError(error.code, error.message)) {
      console.info(
        "Operações indisponíveis: rode o SQL de supabase/schema.sql no SQL Editor.",
      );
      return { operacoes: [], unavailable: true };
    }

    console.error("Falha ao carregar operações:", error.code, error.message);
    throw new Error("Não foi possível carregar as operações.");
  }

  return {
    operacoes: ((data ?? []) as OperacaoRow[])
      .map(mapOperacao)
      .filter((operacao): operacao is Operacao => operacao !== null),
    unavailable: false,
  };
}
