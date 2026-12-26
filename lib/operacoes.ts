export const OPERACAO_TIPOS = ["compra", "venda"] as const;

export type OperacaoTipo = (typeof OPERACAO_TIPOS)[number];

export type Operacao = {
  id: string;
  ticker: string;
  tipo: OperacaoTipo;
  quantidade: number;
  preco: number;
  data: string;
  createdAt: string;
};

export type PosicaoCalculada = {
  ticker: string;
  quantity: number;
  averagePrice: number;
};

export type CarteiraCalculada = {
  posicoes: PosicaoCalculada[];
  realizado: number;
};

export class OperacaoSaldoError extends Error {
  readonly ticker: string;

  constructor(ticker: string) {
    super(`Venda maior que o saldo de ${ticker}.`);
    this.name = "OperacaoSaldoError";
    this.ticker = ticker;
  }
}

const DATE_PATTERN = /^\d{4}-\d{2}-\d{2}$/;

export function isOperacaoTipo(value: string): value is OperacaoTipo {
  return OPERACAO_TIPOS.includes(value as OperacaoTipo);
}

export function isOperacoesSchemaError(
  code: string | undefined,
  message: string | undefined,
) {
  if (code === "42P01" || code === "PGRST205") {
    return true;
  }

  const text = message?.toLowerCase() ?? "";
  return text.includes("operacoes") && text.includes("does not exist");
}

export function hojeSaoPaulo(now = new Date()) {
  return new Intl.DateTimeFormat("en-CA", {
    timeZone: "America/Sao_Paulo",
    year: "numeric",
    month: "2-digit",
    day: "2-digit",
  }).format(now);
}

export function isValidOperacaoDate(value: string) {
  if (!DATE_PATTERN.test(value)) {
    return false;
  }

  const [year, month, day] = value.split("-").map(Number);
  const utc = new Date(Date.UTC(year, month - 1, day));

  return (
    utc.getUTCFullYear() === year &&
    utc.getUTCMonth() === month - 1 &&
    utc.getUTCDate() === day
  );
}

function createdAtMs(value: string) {
  const parsed = Date.parse(value);
  return Number.isFinite(parsed) ? parsed : 0;
}

export function compareOperacoes(left: Operacao, right: Operacao) {
  const byDate = left.data.localeCompare(right.data);
  if (byDate !== 0) {
    return byDate;
  }

  const byCreated = createdAtMs(left.createdAt) - createdAtMs(right.createdAt);
  if (byCreated !== 0) {
    return byCreated;
  }

  return left.id.localeCompare(right.id);
}

export function sortOperacoes(operacoes: Operacao[]) {
  return [...operacoes].sort(compareOperacoes);
}

function applyOperacao(
  saldo: { quantity: number; averagePrice: number; realizado: number },
  operacao: Operacao,
) {
  if (operacao.tipo === "compra") {
    const nextQuantity = saldo.quantity + operacao.quantidade;
    const nextAverage =
      nextQuantity === 0
        ? 0
        : (saldo.quantity * saldo.averagePrice +
            operacao.quantidade * operacao.preco) /
          nextQuantity;

    return {
      quantity: nextQuantity,
      averagePrice: nextAverage,
      realizado: saldo.realizado,
    };
  }

  if (operacao.quantidade > saldo.quantity) {
    throw new OperacaoSaldoError(operacao.ticker);
  }

  return {
    quantity: saldo.quantity - operacao.quantidade,
    averagePrice: saldo.quantity === operacao.quantidade ? 0 : saldo.averagePrice,
    realizado:
      saldo.realizado +
      (operacao.preco - saldo.averagePrice) * operacao.quantidade,
  };
}

export function calcularCarteira(operacoes: Operacao[]): CarteiraCalculada {
  const porTicker = new Map<
    string,
    { quantity: number; averagePrice: number; realizado: number }
  >();

  for (const operacao of sortOperacoes(operacoes)) {
    const ticker = operacao.ticker.trim().toUpperCase();
    const atual = porTicker.get(ticker) ?? {
      quantity: 0,
      averagePrice: 0,
      realizado: 0,
    };

    porTicker.set(ticker, applyOperacao(atual, { ...operacao, ticker }));
  }

  const posicoes = [...porTicker.entries()]
    .filter(([, saldo]) => saldo.quantity > 0)
    .map(([ticker, saldo]) => ({
      ticker,
      quantity: saldo.quantity,
      averagePrice: saldo.averagePrice,
    }))
    .sort((left, right) => left.ticker.localeCompare(right.ticker));

  const realizado = [...porTicker.values()].reduce(
    (total, saldo) => total + saldo.realizado,
    0,
  );

  return { posicoes, realizado };
}

export function carteiraSemOperacao(operacoes: Operacao[], id: string) {
  return calcularCarteira(operacoes.filter((operacao) => operacao.id !== id));
}
