"use server";

import { revalidatePath } from "next/cache";
import {
  ALERTAS_LIMITE,
  isAlertaCondicao,
  isAlertasSchemaError,
} from "@/lib/alertas";
import { getUserAlertas } from "@/lib/alertas-db";
import { requireUser } from "@/lib/supabase/auth";
import { createClient } from "@/lib/supabase/server";
import { isValidTicker, normalizeTicker } from "@/lib/ticker";
import { userCanAccessTicker } from "@/lib/watchlist";

export type AlertaFormState = {
  error?: string;
  ticker?: string;
  condicao?: string;
  precoAlvo?: string;
};

export type AlertaActionState = {
  error?: string;
  message?: string;
};

const UUID_PATTERN =
  /^[0-9a-f]{8}-[0-9a-f]{4}-[1-8][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i;

const SCHEMA_MESSAGE =
  "Os alertas ainda não estão no banco. Rode o SQL de supabase/schema.sql no SQL Editor.";

function readText(formData: FormData, key: string) {
  return String(formData.get(key) ?? "").trim();
}

function parsePositiveNumber(raw: string) {
  const normalized = raw.replace(",", ".");

  if (!/^\d+(\.\d+)?$/.test(normalized)) {
    return null;
  }

  const value = Number(normalized);

  if (!Number.isFinite(value) || value <= 0) {
    return null;
  }

  return value;
}

function revalidateAlertas() {
  revalidatePath("/alertas");
  revalidatePath("/", "layout");
}

function formState(
  error: string,
  values: { ticker: string; condicao: string; precoAlvo: string },
): AlertaFormState {
  return { error, ...values };
}

function writeErrorMessage(
  code: string | undefined,
  message: string | undefined,
) {
  if (isAlertasSchemaError(code, message)) {
    return SCHEMA_MESSAGE;
  }

  if (code === "23505") {
    return "Já existe um alerta igual para esse ticker, condição e preço.";
  }

  if (code === "P0001" || message?.includes("alertas_limit")) {
    return "Máximo de 10 alertas ativos.";
  }

  return "Não foi possível salvar o alerta.";
}

export async function addAlerta(
  _previousState: AlertaFormState,
  formData: FormData,
): Promise<AlertaFormState> {
  const claims = await requireUser();
  const ticker = normalizeTicker(readText(formData, "ticker"));
  const condicao = readText(formData, "condicao").toLowerCase();
  const precoAlvoRaw = readText(formData, "preco_alvo");
  const precoAlvo = parsePositiveNumber(precoAlvoRaw);
  const values = { ticker, condicao, precoAlvo: precoAlvoRaw };

  if (!claims.sub) {
    return { error: "Sessão inválida. Entre de novo." };
  }

  if (!isValidTicker(ticker)) {
    return formState("Informe um ticker válido, como PETR4 ou BOVA11.", values);
  }

  if (!isAlertaCondicao(condicao)) {
    return formState("Escolha acima ou abaixo.", values);
  }

  if (precoAlvo === null) {
    return formState("O preço alvo precisa ser um número maior que zero.", values);
  }

  const allowed = await userCanAccessTicker(ticker);

  if (!allowed) {
    return formState(
      "Só é possível criar alerta para ticker da carteira ou da watchlist.",
      values,
    );
  }

  const { alertas, unavailable } = await getUserAlertas();

  if (unavailable) {
    return formState(SCHEMA_MESSAGE, values);
  }

  const ativos = alertas.filter((alerta) => alerta.ativo).length;

  if (ativos >= ALERTAS_LIMITE) {
    return formState("Máximo de 10 alertas ativos.", values);
  }

  const supabase = await createClient();
  const { error } = await supabase.from("alertas").insert({
    ticker,
    condicao,
    preco_alvo: precoAlvo,
  });

  if (error) {
    return formState(writeErrorMessage(error.code, error.message), values);
  }

  revalidateAlertas();
  return {};
}

export async function pauseAlerta(
  _previousState: AlertaActionState,
  formData: FormData,
): Promise<AlertaActionState> {
  const claims = await requireUser();
  const id = readText(formData, "id");

  if (!claims.sub) {
    return { error: "Sessão inválida. Entre de novo." };
  }

  if (!UUID_PATTERN.test(id)) {
    return { error: "Não foi possível pausar o alerta." };
  }

  const supabase = await createClient();
  const { data, error } = await supabase
    .from("alertas")
    .update({ ativo: false })
    .eq("id", id)
    .eq("user_id", claims.sub)
    .eq("ativo", true)
    .is("disparado_em", null)
    .select("id")
    .maybeSingle();

  if (error) {
    if (isAlertasSchemaError(error.code, error.message)) {
      return { error: SCHEMA_MESSAGE };
    }

    return { error: "Não foi possível pausar o alerta." };
  }

  if (!data) {
    return { error: "Não foi possível pausar o alerta." };
  }

  revalidateAlertas();
  return {};
}

export async function reactivateAlerta(
  _previousState: AlertaActionState,
  formData: FormData,
): Promise<AlertaActionState> {
  const claims = await requireUser();
  const id = readText(formData, "id");

  if (!claims.sub) {
    return { error: "Sessão inválida. Entre de novo." };
  }

  if (!UUID_PATTERN.test(id)) {
    return { error: "Não foi possível reativar o alerta." };
  }

  const { alertas, unavailable } = await getUserAlertas();

  if (unavailable) {
    return { error: SCHEMA_MESSAGE };
  }

  const ativos = alertas.filter((alerta) => alerta.ativo).length;

  if (ativos >= ALERTAS_LIMITE) {
    return { error: "Máximo de 10 alertas ativos." };
  }

  const supabase = await createClient();
  const { data, error } = await supabase
    .from("alertas")
    .update({
      ativo: true,
      disparado_em: null,
      visto_em: null,
    })
    .eq("id", id)
    .eq("user_id", claims.sub)
    .eq("ativo", false)
    .select("id")
    .maybeSingle();

  if (error) {
    return { error: writeErrorMessage(error.code, error.message) };
  }

  if (!data) {
    return { error: "Não foi possível reativar o alerta." };
  }

  revalidateAlertas();
  return {
    message:
      "Alerta reativado. Se o preço já passou do alvo, ele dispara na próxima avaliação.",
  };
}

export async function deleteAlerta(
  _previousState: AlertaActionState,
  formData: FormData,
): Promise<AlertaActionState> {
  const claims = await requireUser();
  const id = readText(formData, "id");

  if (!claims.sub) {
    return { error: "Sessão inválida. Entre de novo." };
  }

  if (!UUID_PATTERN.test(id)) {
    return { error: "Não foi possível excluir o alerta." };
  }

  const supabase = await createClient();
  const { data, error } = await supabase
    .from("alertas")
    .delete()
    .eq("id", id)
    .eq("user_id", claims.sub)
    .select("id")
    .maybeSingle();

  if (error) {
    if (isAlertasSchemaError(error.code, error.message)) {
      return { error: SCHEMA_MESSAGE };
    }

    return { error: "Não foi possível excluir o alerta." };
  }

  if (!data) {
    return { error: "Não foi possível excluir o alerta." };
  }

  revalidateAlertas();
  return {};
}

export async function markAlertasVistos(
  _previousState: AlertaActionState,
  formData: FormData,
): Promise<AlertaActionState> {
  const claims = await requireUser();
  const ids = formData
    .getAll("id")
    .map((value) => String(value).trim())
    .filter((id) => UUID_PATTERN.test(id));

  if (!claims.sub) {
    return { error: "Sessão inválida. Entre de novo." };
  }

  if (ids.length === 0) {
    return { error: "Não foi possível fechar o aviso." };
  }

  const supabase = await createClient();
  const { error } = await supabase
    .from("alertas")
    .update({ visto_em: new Date().toISOString() })
    .eq("user_id", claims.sub)
    .in("id", ids)
    .not("disparado_em", "is", null)
    .is("visto_em", null);

  if (error) {
    if (isAlertasSchemaError(error.code, error.message)) {
      return { error: SCHEMA_MESSAGE };
    }

    return { error: "Não foi possível fechar o aviso." };
  }

  revalidateAlertas();
  return {};
}
