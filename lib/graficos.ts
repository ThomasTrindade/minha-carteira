import { posicaoComCotacao } from "./analise";
import {
  formatCurrency,
  formatPercent,
  formatResult,
  getPositionMetrics,
  type Position,
} from "./portfolio";
import type { Provento } from "./proventos";

export const MESES_CURTOS = [
  "jan",
  "fev",
  "mar",
  "abr",
  "mai",
  "jun",
  "jul",
  "ago",
  "set",
  "out",
  "nov",
  "dez",
] as const;

export type TreemapModo = "resultado" | "dia";

export type BlocoTreemap = {
  ticker: string;
  valor: number;
  percentual: number;
  resultado: number;
  variacaoResultado: number;
  variacaoDia: number | null;
};

export type TreemapCarteira = {
  blocos: BlocoTreemap[];
  total: number;
  semCotacao: number;
};

export type BarraResultado = {
  ticker: string;
  resultado: number;
  rotulo: "Lucro" | "Prejuízo" | "Zero";
  texto: string;
};

export type PontoProventoMes = {
  mes: number;
  rotulo: string;
  valor: number;
};

export type SerieProventosMes = {
  pontos: PontoProventoMes[];
  totalAno: number;
  ano: number;
};

const shareFormatter = new Intl.NumberFormat("pt-BR", {
  style: "percent",
  minimumFractionDigits: 2,
  maximumFractionDigits: 2,
});

function roundMoney(value: number) {
  return Math.round(value * 100) / 100;
}

export function formatParticipacao(value: number) {
  return shareFormatter.format(value);
}

export function razaoDaVariacaoBrapi(value: unknown): number | null {
  if (typeof value !== "number" || !Number.isFinite(value)) {
    return null;
  }

  return value / 100;
}

export function rotuloResultado(value: number): BarraResultado["rotulo"] {
  if (value > 0) {
    return "Lucro";
  }

  if (value < 0) {
    return "Prejuízo";
  }

  return "Zero";
}

export function textoBarraResultado(resultado: number) {
  return `${formatResult(resultado)} ${rotuloResultado(resultado)}`;
}

export function textoModoTreemap(
  bloco: BlocoTreemap,
  modo: TreemapModo,
): string {
  if (modo === "dia") {
    if (bloco.variacaoDia === null) {
      return "Sem variação do dia";
    }

    const sentido =
      bloco.variacaoDia > 0 ? "Alta" : bloco.variacaoDia < 0 ? "Baixa" : "Zero";
    return `${formatPercent(bloco.variacaoDia)} ${sentido}`;
  }

  return `${formatResult(bloco.resultado)} ${rotuloResultado(bloco.resultado)}`;
}

export function percentualModoTreemap(
  bloco: BlocoTreemap,
  modo: TreemapModo,
): string {
  if (modo === "dia") {
    if (bloco.variacaoDia === null) {
      return "Sem variação do dia";
    }

    return formatPercent(bloco.variacaoDia);
  }

  return formatPercent(bloco.variacaoResultado);
}

export function tituloModoTreemap(modo: TreemapModo) {
  return modo === "dia" ? "Variação do dia" : "Resultado";
}

export function legendaModoTreemap(modo: TreemapModo) {
  if (modo === "dia") {
    return [
      "Alta, com sinal +",
      "Baixa, com sinal −",
      "Zero ou sem variação do dia",
    ] as const;
  }

  return ["Lucro, com sinal +", "Prejuízo, com sinal −", "Zero"] as const;
}

export function dadosTreemap(positions: Position[]): TreemapCarteira {
  const quoted = positions.filter(posicaoComCotacao);
  const semCotacao = positions.length - quoted.length;
  const valores = quoted.map((position) => {
    const metrics = getPositionMetrics(position);

    return {
      ticker: position.ticker,
      valor: metrics.current,
      resultado: metrics.result,
      variacaoResultado: metrics.variation,
      variacaoDia:
        position.dayChange !== null && Number.isFinite(position.dayChange)
          ? position.dayChange
          : null,
    };
  });
  const total = roundMoney(
    valores.reduce((sum, item) => sum + item.valor, 0),
  );
  const blocos = valores
    .filter((item) => item.valor > 0)
    .map((item) => ({
      ...item,
      percentual: total === 0 ? 0 : item.valor / total,
    }))
    .sort((left, right) => right.valor - left.valor);

  return { blocos, total, semCotacao };
}

export function dadosResultadoPorAtivo(
  positions: Position[],
): BarraResultado[] {
  return positions
    .filter(posicaoComCotacao)
    .map((position) => {
      const resultado = getPositionMetrics(position).result;

      return {
        ticker: position.ticker,
        resultado,
        rotulo: rotuloResultado(resultado),
        texto: textoBarraResultado(resultado),
      };
    })
    .sort((left, right) => {
      if (right.resultado !== left.resultado) {
        return right.resultado - left.resultado;
      }

      return left.ticker.localeCompare(right.ticker);
    });
}

export function serieProventosPorMes(
  proventos: Provento[],
  ano: number,
): SerieProventosMes {
  const valores = Array.from({ length: 12 }, () => 0);
  const prefixoAno = String(ano);

  for (const provento of proventos) {
    if (!provento.data.startsWith(prefixoAno)) {
      continue;
    }

    const mes = Number(provento.data.slice(5, 7));

    if (!Number.isInteger(mes) || mes < 1 || mes > 12) {
      continue;
    }

    valores[mes - 1] = roundMoney(valores[mes - 1] + roundMoney(provento.valor));
  }

  const pontos = valores.map((valor, index) => ({
    mes: index + 1,
    rotulo: MESES_CURTOS[index],
    valor,
  }));
  const totalAno = roundMoney(valores.reduce((sum, valor) => sum + valor, 0));

  return { pontos, totalAno, ano };
}

export function resumoTreemap(blocos: BlocoTreemap[], modo: TreemapModo) {
  if (blocos.length === 0) {
    return "Nenhuma posição com cotação para montar o mapa.";
  }

  const partes = blocos.map((bloco) => {
    const tamanho = `${bloco.ticker} ${formatCurrency(bloco.valor)} (${formatParticipacao(bloco.percentual)})`;
    return `${tamanho}, ${textoModoTreemap(bloco, modo)}`;
  });

  const criterio =
    modo === "dia" ? "pela variação do dia" : "pelo resultado";
  return `Mapa de calor da carteira por valor de mercado, cor ${criterio}: ${partes.join("; ")}.`;
}

export function resumoResultado(barras: BarraResultado[]) {
  if (barras.length === 0) {
    return "Nenhuma posição com cotação para montar o resultado por ativo.";
  }

  return `Resultado por ativo: ${barras.map((barra) => `${barra.ticker} ${barra.texto}`).join("; ")}.`;
}

export function resumoProventosMes(serie: SerieProventosMes) {
  const mesesComValor = serie.pontos.filter((ponto) => ponto.valor > 0);

  if (mesesComValor.length === 0) {
    return `Proventos por mês em ${serie.ano}: nenhum lançamento neste ano. Total do ano ${formatCurrency(serie.totalAno)}.`;
  }

  return `Proventos por mês em ${serie.ano}: ${mesesComValor
    .map((ponto) => `${ponto.rotulo} ${formatCurrency(ponto.valor)}`)
    .join("; ")}. Total do ano ${formatCurrency(serie.totalAno)}.`;
}
