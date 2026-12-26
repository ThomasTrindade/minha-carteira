import {
  OperacaoSaldoError,
  sortOperacoes,
  type Operacao,
} from "./operacoes";
import {
  getInvestedValue,
  getPortfolioSummary,
  getReturnRate,
  type Position,
} from "./portfolio";
import type { Provento } from "./proventos";

export type FatiaAlocacao = {
  ticker: string;
  valor: number;
  percentual: number;
};

export type AlocacaoCarteira = {
  fatias: FatiaAlocacao[];
  total: number;
  semCotacao: number;
};

export type PontoCusto = {
  data: string;
  valor: number;
};

export type TotalProventoAtivo = {
  ticker: string;
  total: number;
  noAno: number;
};

export type TotaisProventos = {
  total: number;
  noAno: number;
  porAtivo: TotalProventoAtivo[];
};

export type ResultadosAnalise = {
  naoRealizado: number;
  realizado: number;
  resultado: number;
  rentabilidade: number;
  proventos: number;
  comProventos: number;
  rentabilidadeComProventos: number;
};

function roundMoney(value: number) {
  return Math.round(value * 100) / 100;
}

export function posicaoComCotacao(
  position: Position,
): position is Position & { quote: number } {
  return (
    position.quote !== null &&
    Number.isFinite(position.quote) &&
    position.quote > 0
  );
}

export function alocacaoPorAtivo(positions: Position[]): AlocacaoCarteira {
  const quoted = positions.filter(posicaoComCotacao);
  const semCotacao = positions.length - quoted.length;
  const valores = quoted.map((position) => ({
    ticker: position.ticker,
    valor: roundMoney(position.quantity * position.quote),
  }));
  const total = roundMoney(
    valores.reduce((sum, item) => sum + item.valor, 0),
  );

  const fatias = valores
    .filter((item) => item.valor > 0)
    .map((item) => ({
      ticker: item.ticker,
      valor: item.valor,
      percentual: total === 0 ? 0 : item.valor / total,
    }))
    .sort((left, right) => right.valor - left.valor);

  return { fatias, total, semCotacao };
}

export function serieValorInvestido(operacoes: Operacao[]): PontoCusto[] {
  const ordered = sortOperacoes(operacoes);
  const porTicker = new Map<
    string,
    { quantity: number; averagePrice: number }
  >();
  const pontos: PontoCusto[] = [];

  for (const operacao of ordered) {
    const ticker = operacao.ticker.trim().toUpperCase();
    const atual = porTicker.get(ticker) ?? { quantity: 0, averagePrice: 0 };

    if (operacao.tipo === "compra") {
      const nextQuantity = atual.quantity + operacao.quantidade;
      const nextAverage =
        nextQuantity === 0
          ? 0
          : (atual.quantity * atual.averagePrice +
              operacao.quantidade * operacao.preco) /
            nextQuantity;

      porTicker.set(ticker, {
        quantity: nextQuantity,
        averagePrice: nextAverage,
      });
    } else {
      if (operacao.quantidade > atual.quantity) {
        throw new OperacaoSaldoError(ticker);
      }

      // Venda reduz o custo pelo preço médio, nunca pelo preço de venda.
      const nextQuantity = atual.quantity - operacao.quantidade;
      porTicker.set(ticker, {
        quantity: nextQuantity,
        averagePrice: nextQuantity === 0 ? 0 : atual.averagePrice,
      });
    }

    const valor = [...porTicker.values()].reduce((total, saldo) => {
      if (saldo.quantity <= 0) {
        return total;
      }

      return total + roundMoney(saldo.quantity * saldo.averagePrice);
    }, 0);
    const ultimo = pontos[pontos.length - 1];

    if (ultimo && ultimo.data === operacao.data) {
      ultimo.valor = valor;
    } else {
      pontos.push({ data: operacao.data, valor });
    }
  }

  return pontos;
}

export function totaisProventos(
  proventos: Provento[],
  ano: number,
): TotaisProventos {
  const porTicker = new Map<string, { total: number; noAno: number }>();
  let total = 0;
  let noAno = 0;
  const prefixoAno = String(ano);

  for (const provento of proventos) {
    const ticker = provento.ticker.trim().toUpperCase();
    const valor = roundMoney(provento.valor);
    const atual = porTicker.get(ticker) ?? { total: 0, noAno: 0 };
    const noAnoAtual = provento.data.startsWith(prefixoAno);

    atual.total = roundMoney(atual.total + valor);
    if (noAnoAtual) {
      atual.noAno = roundMoney(atual.noAno + valor);
      noAno = roundMoney(noAno + valor);
    }

    total = roundMoney(total + valor);
    porTicker.set(ticker, atual);
  }

  const porAtivo = [...porTicker.entries()]
    .map(([ticker, valores]) => ({ ticker, ...valores }))
    .sort((left, right) => left.ticker.localeCompare(right.ticker));

  return { total, noAno, porAtivo };
}

export function resultadosAnalise(
  positions: Position[],
  realizado: number,
  proventos: number,
): ResultadosAnalise {
  const quoted = positions.filter(posicaoComCotacao);
  const summary = getPortfolioSummary(quoted);
  const investidoComCotacao = quoted.reduce(
    (total, position) => total + getInvestedValue(position),
    0,
  );
  const naoRealizado = summary.result;
  const resultado = roundMoney(naoRealizado + realizado);
  const comProventos = roundMoney(resultado + proventos);

  return {
    naoRealizado,
    realizado: roundMoney(realizado),
    resultado,
    rentabilidade: getReturnRate(naoRealizado, investidoComCotacao),
    proventos: roundMoney(proventos),
    comProventos,
    rentabilidadeComProventos: getReturnRate(
      comProventos,
      investidoComCotacao,
    ),
  };
}

export function notaSemCotacao(quantidade: number) {
  if (quantidade <= 0) {
    return null;
  }

  if (quantidade === 1) {
    return "1 posição sem cotação";
  }

  return `${quantidade} posições sem cotação`;
}
