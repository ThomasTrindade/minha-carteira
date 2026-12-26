"use server";

import { revalidatePath } from "next/cache";
import { hojeSaoPaulo, isValidOperacaoDate } from "@/lib/operacoes";
import { isProventoTipo, isProventosSchemaError } from "@/lib/proventos";
import { requireUser } from "@/lib/supabase/auth";
import { createClient } from "@/lib/supabase/server";
import { TICKER_PATTERN } from "@/lib/ticker";

export type ProventoFormState = {
  error?: string;
  ticker?: string;
  tipo?: string;
  valor?: string;
  data?: string;
};

export type DeleteProventoState = {
  error?: string;
};

const UUID_PATTERN =
  /^[0-9a-f]{8}-[0-9a-f]{4}-[1-8][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i;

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

function formState(
  error: string,
  values: {
    ticker: string;
    tipo: string;
    valor: string;
    data: string;
  },
): ProventoFormState {
  return { error, ...values };
}

function writeErrorMessage(
  code: string | undefined,
  message: string | undefined,
) {
  if (isProventosSchemaError(code, message)) {
    return "Os proventos ainda não estão no banco. Rode o SQL de supabase/schema.sql no SQL Editor.";
  }

  if ((message ?? "").includes("provento_data_futura")) {
    return "A data do provento não pode ser futura.";
  }

  return "Não foi possível salvar o provento.";
}

export async function addProvento(
  _previousState: ProventoFormState,
  formData: FormData,
): Promise<ProventoFormState> {
  const claims = await requireUser();
  const ticker = readText(formData, "ticker").toUpperCase();
  const tipo = readText(formData, "tipo").toLowerCase();
  const valorRaw = readText(formData, "valor");
  const data = readText(formData, "data");
  const valor = parsePositiveNumber(valorRaw);
  const values = { ticker, tipo, valor: valorRaw, data };

  if (!claims.sub) {
    return { error: "Sessão inválida. Entre de novo." };
  }

  if (!TICKER_PATTERN.test(ticker)) {
    return formState("Informe um ticker válido, como PETR4 ou BOVA11.", values);
  }

  if (!isProventoTipo(tipo)) {
    return formState("Escolha dividendo, JCP ou rendimento.", values);
  }

  if (valor === null) {
    return formState("O valor precisa ser um número maior que zero.", values);
  }

  if (!isValidOperacaoDate(data)) {
    return formState("Informe uma data válida.", values);
  }

  if (data > hojeSaoPaulo()) {
    return formState("A data do provento não pode ser futura.", values);
  }

  const supabase = await createClient();
  const { error } = await supabase.from("proventos").insert({
    ticker,
    tipo,
    valor,
    data,
  });

  if (error) {
    return formState(writeErrorMessage(error.code, error.message), values);
  }

  revalidatePath("/analise");
  return {};
}

export async function deleteProvento(
  _previousState: DeleteProventoState,
  formData: FormData,
): Promise<DeleteProventoState> {
  const claims = await requireUser();
  const id = readText(formData, "id");

  if (!claims.sub) {
    return { error: "Sessão inválida. Entre de novo." };
  }

  if (!UUID_PATTERN.test(id)) {
    return { error: "Não foi possível excluir o provento." };
  }

  const supabase = await createClient();
  const { data, error } = await supabase
    .from("proventos")
    .delete()
    .eq("id", id)
    .eq("user_id", claims.sub)
    .select("id")
    .maybeSingle();

  if (error) {
    if (isProventosSchemaError(error.code, error.message)) {
      return {
        error:
          "Os proventos ainda não estão no banco. Rode o SQL de supabase/schema.sql no SQL Editor.",
      };
    }

    return { error: "Não foi possível excluir o provento." };
  }

  if (!data) {
    return { error: "Não foi possível excluir o provento." };
  }

  revalidatePath("/analise");
  return {};
}
