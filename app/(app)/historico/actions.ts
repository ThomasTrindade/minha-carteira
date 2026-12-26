"use server";

import { revalidatePath } from "next/cache";
import { unstable_rethrow } from "next/navigation";
import {
  calcularCarteira,
  carteiraSemOperacao,
  hojeSaoPaulo,
  isOperacaoTipo,
  isOperacoesSchemaError,
  isValidOperacaoDate,
  OperacaoSaldoError,
  type Operacao,
  type OperacaoTipo,
} from "@/lib/operacoes";
import { getUserOperacoes } from "@/lib/operacoes-db";
import { requireUser } from "@/lib/supabase/auth";
import { createClient } from "@/lib/supabase/server";
import { TICKER_PATTERN } from "@/lib/ticker";

export type OperacaoFormState = {
  error?: string;
  ticker?: string;
  tipo?: string;
  quantidade?: string;
  preco?: string;
  data?: string;
};

export type DeleteOperacaoState = {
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

function revalidatePortfolio() {
  revalidatePath("/historico");
  revalidatePath("/carteira");
  revalidatePath("/dashboard");
  revalidatePath("/analise");
  revalidatePath("/mercado");
}

function formState(
  error: string,
  values: {
    ticker: string;
    tipo: string;
    quantidade: string;
    preco: string;
    data: string;
  },
): OperacaoFormState {
  return { error, ...values };
}

function writeErrorMessage(
  code: string | undefined,
  message: string | undefined,
) {
  if (isOperacoesSchemaError(code, message)) {
    return "O histórico de operações ainda não está no banco. Rode o SQL de supabase/schema.sql no SQL Editor.";
  }

  const text = message ?? "";

  if (code === "P0001" || text.includes("operacao_saldo_negativo")) {
    return "Nessa data, a venda é maior que a quantidade disponível desse ticker.";
  }

  if (text.includes("operacao_data_futura")) {
    return "A data da operação não pode ser futura.";
  }

  return "Não foi possível salvar a operação.";
}

function validateOperacaoInput(formData: FormData) {
  const ticker = readText(formData, "ticker").toUpperCase();
  const tipo = readText(formData, "tipo").toLowerCase();
  const quantidadeRaw = readText(formData, "quantidade");
  const precoRaw = readText(formData, "preco");
  const data = readText(formData, "data");
  const quantidade = parsePositiveNumber(quantidadeRaw);
  const preco = parsePositiveNumber(precoRaw);
  const values = {
    ticker,
    tipo,
    quantidade: quantidadeRaw,
    preco: precoRaw,
    data,
  };

  if (!TICKER_PATTERN.test(ticker)) {
    return {
      ok: false as const,
      state: formState("Informe um ticker válido, como PETR4 ou BOVA11.", values),
    };
  }

  if (!isOperacaoTipo(tipo)) {
    return {
      ok: false as const,
      state: formState("Escolha compra ou venda.", values),
    };
  }

  if (quantidade === null) {
    return {
      ok: false as const,
      state: formState(
        "A quantidade precisa ser um número maior que zero.",
        values,
      ),
    };
  }

  if (preco === null) {
    return {
      ok: false as const,
      state: formState("O preço precisa ser um número maior que zero.", values),
    };
  }

  if (!isValidOperacaoDate(data)) {
    return {
      ok: false as const,
      state: formState("Informe uma data válida.", values),
    };
  }

  if (data > hojeSaoPaulo()) {
    return {
      ok: false as const,
      state: formState("A data da operação não pode ser futura.", values),
    };
  }

  return {
    ok: true as const,
    ticker,
    tipo: tipo as OperacaoTipo,
    quantidade,
    preco,
    data,
    values,
  };
}

export async function addOperacao(
  _previousState: OperacaoFormState,
  formData: FormData,
): Promise<OperacaoFormState> {
  const claims = await requireUser();
  const parsed = validateOperacaoInput(formData);

  if (!parsed.ok) {
    return parsed.state;
  }

  if (!claims.sub) {
    return { error: "Sessão inválida. Entre de novo." };
  }

  try {
    const { operacoes: atuais, unavailable } = await getUserOperacoes();

    if (unavailable) {
      return formState(
        "O histórico de operações ainda não está no banco. Rode o SQL de supabase/schema.sql no SQL Editor.",
        parsed.values,
      );
    }

    const candidata: Operacao = {
      id: "nova",
      ticker: parsed.ticker,
      tipo: parsed.tipo,
      quantidade: parsed.quantidade,
      preco: parsed.preco,
      data: parsed.data,
      createdAt: new Date().toISOString(),
    };

    calcularCarteira([...atuais, candidata]);
  } catch (error) {
    unstable_rethrow(error);

    if (error instanceof OperacaoSaldoError) {
      return formState(
        "Nessa data, a venda é maior que a quantidade disponível desse ticker.",
        parsed.values,
      );
    }

    return formState("Não foi possível salvar a operação.", parsed.values);
  }

  const supabase = await createClient();
  const { error } = await supabase.from("operacoes").insert({
    ticker: parsed.ticker,
    tipo: parsed.tipo,
    quantidade: parsed.quantidade,
    preco: parsed.preco,
    data: parsed.data,
  });

  if (error) {
    return formState(writeErrorMessage(error.code, error.message), parsed.values);
  }

  revalidatePortfolio();
  revalidatePath(`/ativo/${parsed.ticker}`);
  return {};
}

export async function deleteOperacao(
  _previousState: DeleteOperacaoState,
  formData: FormData,
): Promise<DeleteOperacaoState> {
  const claims = await requireUser();
  const id = readText(formData, "id");

  if (!claims.sub) {
    return { error: "Sessão inválida. Entre de novo." };
  }

  if (!UUID_PATTERN.test(id)) {
    return { error: "Não foi possível excluir a operação." };
  }

  try {
    const { operacoes, unavailable } = await getUserOperacoes();

    if (unavailable) {
      return {
        error:
          "O histórico de operações ainda não está no banco. Rode o SQL de supabase/schema.sql no SQL Editor.",
      };
    }

    const alvo = operacoes.find((operacao) => operacao.id === id);

    if (!alvo) {
      return { error: "Não foi possível excluir a operação." };
    }

    carteiraSemOperacao(operacoes, id);
  } catch (error) {
    unstable_rethrow(error);

    if (error instanceof OperacaoSaldoError) {
      return {
        error:
          "Não é possível excluir esta operação porque o saldo ficaria negativo.",
      };
    }

    return { error: "Não foi possível excluir a operação." };
  }

  const supabase = await createClient();
  const { data, error } = await supabase
    .from("operacoes")
    .delete()
    .eq("id", id)
    .eq("user_id", claims.sub)
    .select("ticker")
    .maybeSingle();

  if (error) {
    const text = error.message ?? "";

    if (isOperacoesSchemaError(error.code, error.message)) {
      return {
        error:
          "O histórico de operações ainda não está no banco. Rode o SQL de supabase/schema.sql no SQL Editor.",
      };
    }

    if (error.code === "P0001" || text.includes("operacao_saldo_negativo")) {
      return {
        error:
          "Não é possível excluir esta operação porque o saldo ficaria negativo.",
      };
    }

    return { error: "Não foi possível excluir a operação." };
  }

  if (!data) {
    return { error: "Não foi possível excluir a operação." };
  }

  revalidatePortfolio();

  if (typeof data.ticker === "string") {
    revalidatePath(`/ativo/${data.ticker}`);
  }

  return {};
}
