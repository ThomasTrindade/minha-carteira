import "server-only";

import {
  isProventoTipo,
  isProventosSchemaError,
  type Provento,
} from "@/lib/proventos";
import { requireUser } from "@/lib/supabase/auth";
import { createClient } from "@/lib/supabase/server";

type ProventoRow = {
  id: string;
  ticker: string;
  tipo: string;
  valor: number | string;
  data: string;
  created_at: string;
};

export type UserProventos = {
  proventos: Provento[];
  unavailable: boolean;
};

function toNumber(value: number | string) {
  return typeof value === "number" ? value : Number(value);
}

function mapProvento(row: ProventoRow): Provento | null {
  const tipo = row.tipo.trim().toLowerCase();

  if (!isProventoTipo(tipo)) {
    return null;
  }

  return {
    id: row.id,
    ticker: row.ticker.trim().toUpperCase(),
    tipo,
    valor: toNumber(row.valor),
    data: row.data,
    createdAt: row.created_at,
  };
}

export async function getUserProventos(): Promise<UserProventos> {
  const claims = await requireUser();
  const userId = claims.sub;

  if (!userId) {
    return { proventos: [], unavailable: false };
  }

  const supabase = await createClient();
  const { data, error } = await supabase
    .from("proventos")
    .select("id, ticker, tipo, valor, data, created_at")
    .eq("user_id", userId)
    .order("data", { ascending: false })
    .order("created_at", { ascending: false })
    .order("id", { ascending: false });

  if (error) {
    if (isProventosSchemaError(error.code, error.message)) {
      console.info(
        "Proventos indisponíveis: rode o SQL de supabase/schema.sql no SQL Editor.",
      );
      return { proventos: [], unavailable: true };
    }

    console.error("Falha ao carregar proventos:", error.code, error.message);
    throw new Error("Não foi possível carregar os proventos.");
  }

  return {
    proventos: ((data ?? []) as ProventoRow[])
      .map(mapProvento)
      .filter((provento): provento is Provento => provento !== null),
    unavailable: false,
  };
}
