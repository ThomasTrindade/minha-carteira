import { posicaoComCotacao } from "./analise";
import { razaoDaVariacaoBrapi } from "./graficos";
import { formatHoraDado, instanteDoDado } from "./ibov-regras";
import { formatCurrency, formatPercent, type Position } from "./portfolio";

const participacaoFormatter = new Intl.NumberFormat("pt-BR", {
  style: "percent",
  minimumFractionDigits: 2,
  maximumFractionDigits: 2,
});
import { isValidTicker, normalizeTicker } from "./ticker";

export const LISTA_MERCADO_LIMITE = 100;
export const MAIS_NEGOCIADAS_LIMITE = 10;
export const RANKING_LIMITE = 5;
export const LIMITE_BUSCAS_SETOR_POR_VISITA = 2;
export const SETOR_CACHE_SEGUNDOS = 30 * 24 * 3600;
export const SEM_SETOR = "Sem setor";

export const TITULO_MAIORES_ALTAS =
  "Maiores altas entre as 100 mais negociadas";
export const TITULO_MAIORES_BAIXAS =
  "Maiores baixas entre as 100 mais negociadas";
export const TITULO_MAIS_NEGOCIADAS = "Mais negociadas";

const SETOR_TRADUCAO: Record<string, string> = {
  "Retail Trade": "Comércio varejista",
  "Energy Minerals": "Petróleo e minerais energéticos",
  "Health Services": "Serviços de saúde",
  Utilities: "Utilidade pública",
  Finance: "Finanças",
  "Consumer Services": "Serviços ao consumidor",
  "Consumer Non-Durables": "Bens de consumo não duráveis",
  "Non-Energy Minerals": "Mineração",
  "Commercial Services": "Serviços comerciais",
  "Distribution Services": "Distribuição",
  Transportation: "Transportes",
  "Technology Services": "Tecnologia",
  "Process Industries": "Indústria de processos",
  Communications: "Comunicações",
  "Producer Manufacturing": "Bens de capital",
  Miscellaneous: "Diversos",
  "Electronic Technology": "Tecnologia eletrônica",
  "Industrial Services": "Serviços industriais",
  "Health Technology": "Tecnologia em saúde",
  "Consumer Durables": "Bens de consumo duráveis",
};

export type ItemListaMercado = {
  ticker: string;
  preco: number;
  variacao: number | null;
  volume: number | null;
  setor: string | null;
};

export type RankingMercado = {
  altas: ItemListaMercado[];
  baixas: ItemListaMercado[];
  maisNegociadas: ItemListaMercado[];
};

export type FatiaSetor = {
  setor: string;
  rotulo: string;
  valor: number;
  percentual: number;
};

export type AlocacaoSetor = {
  fatias: FatiaSetor[];
  total: number;
  semCotacao: number;
};

export type ResultadoBuscaTicker = {
  symbol?: string;
  stock?: string;
  setor?: string | null;
  sector?: string | null;
};

type TickerBusca = {
  symbol?: string;
  stock?: string;
};

function roundMoney(value: number) {
  return Math.round(value * 100) / 100;
}

function textoSetor(value: unknown) {
  if (typeof value !== "string") {
    return null;
  }

  const setor = value.trim();
  return setor ? setor : null;
}

export function nomeSetorExibicao(setor: string | null | undefined) {
  const original = textoSetor(setor);

  if (!original) {
    return SEM_SETOR;
  }

  return SETOR_TRADUCAO[original] ?? original;
}

export function escolherTickerExato<T extends TickerBusca>(
  results: T[] | undefined,
  tickerPedido: string,
): T | null {
  const wanted = normalizeTicker(tickerPedido);

  if (!wanted || !results) {
    return null;
  }

  return (
    results.find((item) => {
      const symbol = normalizeTicker(item.symbol ?? item.stock ?? "");
      return symbol === wanted;
    }) ?? null
  );
}

export function setorDaBuscaExata(
  results: ResultadoBuscaTicker[] | undefined,
  tickerPedido: string,
) {
  const match = escolherTickerExato(results, tickerPedido);

  if (!match) {
    return null;
  }

  return textoSetor(match.setor ?? match.sector);
}

export function podeAbrirPaginaAtivo(input: {
  ticker: string;
  naCarteira: boolean;
  naWatchlist: boolean;
  tickersListaEmCache: readonly string[] | null;
}) {
  const ticker = normalizeTicker(input.ticker);

  if (!isValidTicker(ticker)) {
    return false;
  }

  if (input.naCarteira || input.naWatchlist) {
    return true;
  }

  if (!input.tickersListaEmCache) {
    return false;
  }

  return input.tickersListaEmCache.includes(ticker);
}

export function parseItemListaV2(raw: unknown): ItemListaMercado | null {
  if (!raw || typeof raw !== "object") {
    return null;
  }

  const item = raw as {
    symbol?: unknown;
    sector?: unknown;
    quote?: {
      lastPrice?: unknown;
      changePercent?: unknown;
      volume?: unknown;
    };
  };
  const ticker = normalizeTicker(String(item.symbol ?? ""));
  const preco = item.quote?.lastPrice;

  if (
    !isValidTicker(ticker) ||
    typeof preco !== "number" ||
    !Number.isFinite(preco) ||
    preco <= 0
  ) {
    return null;
  }

  const volume = item.quote?.volume;

  return {
    ticker,
    preco,
    variacao: razaoDaVariacaoBrapi(item.quote?.changePercent),
    volume:
      typeof volume === "number" && Number.isFinite(volume) ? volume : null,
    setor: textoSetor(item.sector),
  };
}

export function parseListaTickersV2(results: unknown): ItemListaMercado[] {
  if (!Array.isArray(results)) {
    return [];
  }

  const seen = new Set<string>();
  const itens: ItemListaMercado[] = [];

  for (const raw of results) {
    const item = parseItemListaV2(raw);

    if (!item || seen.has(item.ticker)) {
      continue;
    }

    seen.add(item.ticker);
    itens.push(item);

    if (itens.length >= LISTA_MERCADO_LIMITE) {
      break;
    }
  }

  return itens;
}

function compararTicker(left: ItemListaMercado, right: ItemListaMercado) {
  return left.ticker.localeCompare(right.ticker);
}

export function rankingMercado(itens: ItemListaMercado[]): RankingMercado {
  const validos = itens.filter(
    (item) => Number.isFinite(item.preco) && item.preco > 0,
  );
  const comVariacao = validos.filter(
    (item) => item.variacao !== null && Number.isFinite(item.variacao),
  );

  const altas = comVariacao
    .filter((item) => (item.variacao ?? 0) > 0)
    .sort((left, right) => {
      const delta = (right.variacao ?? 0) - (left.variacao ?? 0);
      return delta !== 0 ? delta : compararTicker(left, right);
    })
    .slice(0, RANKING_LIMITE);

  const baixas = comVariacao
    .filter((item) => (item.variacao ?? 0) < 0)
    .sort((left, right) => {
      const delta = (left.variacao ?? 0) - (right.variacao ?? 0);
      return delta !== 0 ? delta : compararTicker(left, right);
    })
    .slice(0, RANKING_LIMITE);

  return {
    altas,
    baixas,
    maisNegociadas: validos.slice(0, MAIS_NEGOCIADAS_LIMITE),
  };
}

export function mapaSetorDaLista(itens: ItemListaMercado[]) {
  const mapa = new Map<string, string | null>();

  for (const item of itens) {
    mapa.set(item.ticker, item.setor);
  }

  return mapa;
}

export function tickersSemSetorNaLista(
  tickers: string[],
  mapaLista: Map<string, string | null>,
) {
  const seen = new Set<string>();
  const pendentes: string[] = [];

  for (const raw of tickers) {
    const ticker = normalizeTicker(raw);

    if (!isValidTicker(ticker) || seen.has(ticker) || mapaLista.has(ticker)) {
      continue;
    }

    seen.add(ticker);
    pendentes.push(ticker);
  }

  return pendentes.sort((left, right) => left.localeCompare(right));
}

export function planejarBuscasSetor(input: {
  tickersPendentes: string[];
  tickersComCache: readonly string[];
  limite?: number;
}) {
  const cache = new Set(
    input.tickersComCache.map((ticker) => normalizeTicker(ticker)),
  );
  const limite = input.limite ?? LIMITE_BUSCAS_SETOR_POR_VISITA;
  const semCache = tickersSemSetorNaLista(
    input.tickersPendentes,
    new Map(),
  ).filter((ticker) => !cache.has(ticker));

  return {
    buscarAgora: semCache.slice(0, Math.max(0, limite)),
    adiadosPorLimite: semCache.slice(Math.max(0, limite)),
  };
}

export function resolverSetorAtivo(
  ticker: string,
  mapaLista: Map<string, string | null>,
  mapaBusca: Map<string, string | null>,
) {
  const normalized = normalizeTicker(ticker);

  if (mapaLista.has(normalized)) {
    return mapaLista.get(normalized) ?? null;
  }

  if (mapaBusca.has(normalized)) {
    return mapaBusca.get(normalized) ?? null;
  }

  return null;
}

export function alocacaoPorSetor(
  positions: Position[],
  setorPorTicker: Record<string, string | null>,
): AlocacaoSetor {
  const quoted = positions.filter(posicaoComCotacao);
  const semCotacao = positions.length - quoted.length;
  const porSetor = new Map<string, number>();

  for (const position of quoted) {
    const valor = roundMoney(position.quantity * position.quote);

    if (valor <= 0) {
      continue;
    }

    const setor = nomeSetorExibicao(setorPorTicker[position.ticker] ?? null);
    porSetor.set(setor, roundMoney((porSetor.get(setor) ?? 0) + valor));
  }

  const total = roundMoney(
    [...porSetor.values()].reduce((sum, valor) => sum + valor, 0),
  );
  const fatias = [...porSetor.entries()]
    .map(([setor, valor]) => ({
      setor,
      rotulo: setor,
      valor,
      percentual: total === 0 ? 0 : valor / total,
    }))
    .sort((left, right) => {
      if (left.setor === SEM_SETOR) {
        return 1;
      }

      if (right.setor === SEM_SETOR) {
        return -1;
      }

      if (right.valor !== left.valor) {
        return right.valor - left.valor;
      }

      return left.setor.localeCompare(right.setor);
    });

  return { fatias, total, semCotacao };
}

export function notaLimiteBuscasSetor(quantidadeAdiada: number) {
  if (quantidadeAdiada <= 0) {
    return null;
  }

  if (quantidadeAdiada === 1) {
    return "1 ativo ficou em Sem setor porque esta visita busca no máximo 2 papéis fora da lista.";
  }

  return `${quantidadeAdiada} ativos ficaram em Sem setor porque esta visita busca no máximo 2 papéis fora da lista.`;
}

export function instanteListaMercado(
  requestedAt: unknown,
  dateHeader: string | null,
) {
  return instanteDoDado(requestedAt, dateHeader);
}

export function textoAtualizadoLista(instante: Date | null) {
  return `Atualizado às ${formatHoraDado(instante)}, atraso de até 30 min`;
}

export function textoVariacaoLista(variacao: number | null) {
  if (variacao === null || !Number.isFinite(variacao)) {
    return "Sem variação";
  }

  return formatPercent(variacao);
}

export function textoPrecoLista(preco: number) {
  return formatCurrency(preco);
}

export function resumoAlocacaoSetor(fatias: FatiaSetor[]) {
  if (fatias.length === 0) {
    return "Nenhuma posição com cotação para montar a alocação por setor.";
  }

  return `Alocação por setor: ${fatias
    .map(
      (fatia) =>
        `${fatia.rotulo} ${formatCurrency(fatia.valor)} (${participacaoFormatter.format(fatia.percentual)})`,
    )
    .join("; ")}.`;
}
