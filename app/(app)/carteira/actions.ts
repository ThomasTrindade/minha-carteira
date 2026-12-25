"use server";

import { revalidatePath } from "next/cache";
import { requireUser } from "@/lib/supabase/auth";
import { createClient } from "@/lib/supabase/server";
import { TICKER_PATTERN } from "@/lib/ticker";

export type PositionFormState = {
  error?: string;
  ticker?: string;
  quantidade?: string;
  precoMedio?: string;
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

function validatePositionInput(formData: FormData) {
  const ticker = readText(formData, "ticker").toUpperCase();
  const quantidadeRaw = readText(formData, "quantidade");
  const precoMedioRaw = readText(formData, "preco_medio");
  const quantidade = parsePositiveNumber(quantidadeRaw);
  const precoMedio = parsePositiveNumber(precoMedioRaw);

  if (!TICKER_PATTERN.test(ticker)) {
    return {
      ok: false as const,
      state: {
        error: "Informe um ticker válido, como PETR4 ou BOVA11.",
        ticker,
        quantidade: quantidadeRaw,
        precoMedio: precoMedioRaw,
      },
    };
  }

  if (quantidade === null) {
    return {
      ok: false as const,
      state: {
        error: "A quantidade precisa ser um número maior que zero.",
        ticker,
        quantidade: quantidadeRaw,
        precoMedio: precoMedioRaw,
      },
    };
  }

  if (precoMedio === null) {
    return {
      ok: false as const,
      state: {
        error: "O preço médio precisa ser um número maior que zero.",
        ticker,
        quantidade: quantidadeRaw,
        precoMedio: precoMedioRaw,
      },
    };
  }

  return { ok: true as const, ticker, quantidade, precoMedio };
}

function revalidatePortfolio() {
  revalidatePath("/carteira");
  revalidatePath("/dashboard");
  revalidatePath("/mercado");
}

export async function addPosition(
  _previousState: PositionFormState,
  formData: FormData,
): Promise<PositionFormState> {
  const claims = await requireUser();
  const parsed = validatePositionInput(formData);

  if (!parsed.ok) {
    return parsed.state;
  }

  if (!claims.sub) {
    return { error: "Sessão inválida. Entre de novo." };
  }

  const supabase = await createClient();
  const { error } = await supabase.from("posicoes").insert({
    ticker: parsed.ticker,
    quantidade: parsed.quantidade,
    preco_medio: parsed.precoMedio,
  });

  if (error) {
    if (error.code === "23505") {
      return {
        error: "Você já tem uma posição nesse ticker.",
        ticker: parsed.ticker,
        quantidade: String(parsed.quantidade),
        precoMedio: String(parsed.precoMedio),
      };
    }

    return {
      error: "Não foi possível adicionar a posição.",
      ticker: parsed.ticker,
      quantidade: String(parsed.quantidade),
      precoMedio: String(parsed.precoMedio),
    };
  }

  revalidatePortfolio();
  return {};
}

export async function deletePosition(formData: FormData) {
  const claims = await requireUser();
  const id = readText(formData, "id");

  if (!claims.sub || !UUID_PATTERN.test(id)) {
    return;
  }

  const supabase = await createClient();
  await supabase
    .from("posicoes")
    .delete()
    .eq("id", id)
    .eq("user_id", claims.sub);

  revalidatePortfolio();
}
