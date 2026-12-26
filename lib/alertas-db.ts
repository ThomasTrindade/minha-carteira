import "server-only";

import {
  isAlertaCondicao,
  isAlertasSchemaError,
  type AlertaCondicao,
} from "@/lib/alertas";
import { requireUser } from "@/lib/supabase/auth";
import { createClient } from "@/lib/supabase/server";

export type AlertaRecord = {
  id: string;
  ticker: string;
  condicao: AlertaCondicao;
  precoAlvo: number;
  ativo: boolean;
  disparadoEm: string | null;
  vistoEm: string | null;
  createdAt: string;
};

export type UserAlertas = {
  alertas: AlertaRecord[];
  unavailable: boolean;
};

type AlertaRow = {
  id: string;
  ticker: string;
  condicao: string;
  preco_alvo: number | string;
  ativo: boolean;
  disparado_em: string | null;
  visto_em: string | null;
  created_at: string;
};

function toNumber(value: number | string) {
  return typeof value === "number" ? value : Number(value);
}

function mapAlerta(row: AlertaRow): AlertaRecord | null {
  const condicao = row.condicao.trim().toLowerCase();

  if (!isAlertaCondicao(condicao)) {
    return null;
  }

  return {
    id: row.id,
    ticker: row.ticker.trim().toUpperCase(),
    condicao,
    precoAlvo: toNumber(row.preco_alvo),
    ativo: row.ativo,
    disparadoEm: row.disparado_em,
    vistoEm: row.visto_em,
    createdAt: row.created_at,
  };
}

function mapAlertas(rows: AlertaRow[] | null) {
  return (rows ?? [])
    .map(mapAlerta)
    .filter((alerta): alerta is AlertaRecord => alerta !== null);
}

export async function getUserAlertas(): Promise<UserAlertas> {
  const claims = await requireUser();
  const userId = claims.sub;

  if (!userId) {
    return { alertas: [], unavailable: false };
  }

  const supabase = await createClient();
  const { data, error } = await supabase
    .from("alertas")
    .select(
      "id, ticker, condicao, preco_alvo, ativo, disparado_em, visto_em, created_at",
    )
    .eq("user_id", userId)
    .order("created_at", { ascending: false })
    .order("id", { ascending: false });

  if (error) {
    if (isAlertasSchemaError(error.code, error.message)) {
      console.info(
        "Alertas indisponíveis: rode o SQL de supabase/schema.sql no SQL Editor.",
      );
      return { alertas: [], unavailable: true };
    }

    console.error("Falha ao carregar alertas:", error.code, error.message);
    throw new Error("Não foi possível carregar os alertas.");
  }

  return {
    alertas: mapAlertas((data ?? []) as AlertaRow[]),
    unavailable: false,
  };
}

export async function getAlertasNaoVistos(): Promise<UserAlertas> {
  const claims = await requireUser();
  const userId = claims.sub;

  if (!userId) {
    return { alertas: [], unavailable: false };
  }

  const supabase = await createClient();
  const { data, error } = await supabase
    .from("alertas")
    .select(
      "id, ticker, condicao, preco_alvo, ativo, disparado_em, visto_em, created_at",
    )
    .eq("user_id", userId)
    .not("disparado_em", "is", null)
    .is("visto_em", null)
    .order("disparado_em", { ascending: false });

  if (error) {
    if (isAlertasSchemaError(error.code, error.message)) {
      return { alertas: [], unavailable: true };
    }

    console.error(
      "Falha ao carregar avisos de alerta:",
      error.code,
      error.message,
    );
    return { alertas: [], unavailable: false };
  }

  return {
    alertas: mapAlertas((data ?? []) as AlertaRow[]),
    unavailable: false,
  };
}

export async function dispararAlerta(id: string): Promise<boolean> {
  const claims = await requireUser();
  const userId = claims.sub;

  if (!userId) {
    return false;
  }

  const supabase = await createClient();
  const { data, error } = await supabase
    .from("alertas")
    .update({
      ativo: false,
      disparado_em: new Date().toISOString(),
      visto_em: null,
    })
    .eq("id", id)
    .eq("user_id", userId)
    .eq("ativo", true)
    .select("id");

  if (error) {
    console.error("Falha ao disparar alerta:", error.code, error.message);
    return false;
  }

  return (data ?? []).length > 0;
}
