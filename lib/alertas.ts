export const ALERTA_CONDICOES = ["acima", "abaixo"] as const;

export type AlertaCondicao = (typeof ALERTA_CONDICOES)[number];

export const ALERTAS_LIMITE = 10;

export type AlertaEstado = "vigiando" | "pausado" | "disparado";

export type AlertaAvaliacao = {
  id: string;
  ticker: string;
  condicao: AlertaCondicao;
  precoAlvo: number;
  ativo: boolean;
};

export function isAlertaCondicao(value: string): value is AlertaCondicao {
  return ALERTA_CONDICOES.includes(value as AlertaCondicao);
}

export function alertaAtingiuAlvo(
  condicao: AlertaCondicao,
  precoAlvo: number,
  cotacao: number | null,
) {
  if (cotacao === null || !Number.isFinite(cotacao) || !Number.isFinite(precoAlvo)) {
    return false;
  }

  if (condicao === "acima") {
    return cotacao > precoAlvo;
  }

  return cotacao < precoAlvo;
}

export function estadoAlerta(
  ativo: boolean,
  disparadoEm: string | null,
): AlertaEstado {
  if (disparadoEm) {
    return "disparado";
  }

  if (ativo) {
    return "vigiando";
  }

  return "pausado";
}

export function labelEstadoAlerta(
  estado: AlertaEstado,
  disparadoEmFormatado?: string,
) {
  if (estado === "disparado") {
    return disparadoEmFormatado
      ? `Disparado em ${disparadoEmFormatado}`
      : "Disparado";
  }

  if (estado === "pausado") {
    return "Pausado";
  }

  return "Vigiando";
}

export function alertasPendentes<T extends AlertaAvaliacao>(
  alertas: T[],
  quotes: Record<string, number | null | undefined>,
): T[] {
  return alertas.filter((alerta) => {
    if (!alerta.ativo) {
      return false;
    }

    const cotacao = quotes[alerta.ticker];

    if (typeof cotacao !== "number") {
      return false;
    }

    return alertaAtingiuAlvo(alerta.condicao, alerta.precoAlvo, cotacao);
  });
}

export function quotesFromQuotedItems(
  items: Array<{ ticker: string; quote: number | null }>,
) {
  const quotes: Record<string, number | null> = {};

  for (const item of items) {
    quotes[item.ticker] = item.quote;
  }

  return quotes;
}

export function isAlertasSchemaError(
  code: string | undefined,
  message: string | undefined,
) {
  if (
    code === "42P01" ||
    code === "42501" ||
    code === "PGRST205" ||
    code === "PGRST204"
  ) {
    return true;
  }

  const text = message?.toLowerCase() ?? "";
  return (
    text.includes("alertas") &&
    (text.includes("does not exist") ||
      text.includes("schema cache") ||
      text.includes("permission denied"))
  );
}
