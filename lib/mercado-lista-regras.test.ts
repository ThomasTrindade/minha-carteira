import { describe, expect, it } from "vitest";
import {
  alocacaoPorSetor,
  escolherTickerExato,
  nomeSetorExibicao,
  planejarBuscasSetor,
  podeAbrirPaginaAtivo,
  rankingMercado,
  resolverSetorAtivo,
  setorDaBuscaExata,
  SEM_SETOR,
  type ItemListaMercado,
} from "./mercado-lista-regras";
import type { Position } from "./portfolio";

function item(
  partial: Partial<ItemListaMercado> & Pick<ItemListaMercado, "ticker">,
): ItemListaMercado {
  return {
    ticker: partial.ticker,
    preco: partial.preco ?? 10,
    variacao: partial.variacao === undefined ? 0.01 : partial.variacao,
    volume: partial.volume ?? 1000,
    setor: partial.setor === undefined ? "Finance" : partial.setor,
  };
}

function position(
  partial: Partial<Position> & Pick<Position, "ticker">,
): Position {
  return {
    id: partial.id ?? partial.ticker,
    ticker: partial.ticker,
    quantity: partial.quantity ?? 10,
    averagePrice: partial.averagePrice ?? 10,
    quote: partial.quote === undefined ? 12 : partial.quote,
    dayChange: partial.dayChange === undefined ? 0.01 : partial.dayChange,
  };
}

describe("rankingMercado", () => {
  it("desempata altas e baixas pelo ticker", () => {
    const ranking = rankingMercado([
      item({ ticker: "VALE3", variacao: 0.02 }),
      item({ ticker: "PETR4", variacao: 0.02 }),
      item({ ticker: "ITUB4", variacao: -0.03 }),
      item({ ticker: "BBAS3", variacao: -0.03 }),
    ]);

    expect(ranking.altas.map((entry) => entry.ticker)).toEqual([
      "PETR4",
      "VALE3",
    ]);
    expect(ranking.baixas.map((entry) => entry.ticker)).toEqual([
      "BBAS3",
      "ITUB4",
    ]);
  });

  it("deixa variação nula e zero fora de altas e baixas", () => {
    const ranking = rankingMercado([
      item({ ticker: "PETR4", variacao: 0.04 }),
      item({ ticker: "VALE3", variacao: null }),
      item({ ticker: "WEGE3", variacao: 0 }),
      item({ ticker: "ITUB4", variacao: -0.02 }),
    ]);

    expect(ranking.altas.map((entry) => entry.ticker)).toEqual(["PETR4"]);
    expect(ranking.baixas.map((entry) => entry.ticker)).toEqual(["ITUB4"]);
    expect(ranking.maisNegociadas.map((entry) => entry.ticker)).toEqual([
      "PETR4",
      "VALE3",
      "WEGE3",
      "ITUB4",
    ]);
  });

  it("devolve menos de 5 itens quando o recorte é curto", () => {
    const ranking = rankingMercado([
      item({ ticker: "PETR4", variacao: 0.03 }),
      item({ ticker: "VALE3", variacao: 0.01 }),
      item({ ticker: "ITUB4", variacao: -0.01 }),
    ]);

    expect(ranking.altas).toHaveLength(2);
    expect(ranking.baixas).toHaveLength(1);
    expect(ranking.maisNegociadas).toHaveLength(3);
  });
});

describe("mapa de setor", () => {
  it("marca como Sem setor o ativo ausente da lista e da busca", () => {
    const mapaLista = new Map<string, string | null>([
      ["PETR4", "Energy Minerals"],
    ]);
    const mapaBusca = new Map<string, string | null>();
    const setorPorTicker = {
      PETR4: resolverSetorAtivo("PETR4", mapaLista, mapaBusca),
      AAAA3: resolverSetorAtivo("AAAA3", mapaLista, mapaBusca),
    };
    const alocacao = alocacaoPorSetor(
      [
        position({ ticker: "PETR4", quantity: 10, quote: 20 }),
        position({ ticker: "AAAA3", quantity: 5, quote: 10 }),
      ],
      setorPorTicker,
    );

    expect(setorPorTicker.AAAA3).toBeNull();
    expect(alocacao.fatias.map((fatia) => fatia.setor)).toEqual([
      "Petróleo e minerais energéticos",
      SEM_SETOR,
    ]);
    expect(alocacao.fatias[1]).toMatchObject({
      setor: SEM_SETOR,
      valor: 50,
    });
  });

  it("usa o nome original quando o setor não está no mapa de tradução", () => {
    expect(nomeSetorExibicao("Setor Novo")).toBe("Setor Novo");
    expect(nomeSetorExibicao(null)).toBe(SEM_SETOR);
  });
});

describe("planejarBuscasSetor", () => {
  it("faz no máximo 2 buscas novas e deixa o restante para depois", () => {
    const plano = planejarBuscasSetor({
      tickersPendentes: ["WEGE3", "AAAA3", "BBBB3"],
      tickersComCache: [],
    });

    expect(plano.buscarAgora).toEqual(["AAAA3", "BBBB3"]);
    expect(plano.adiadosPorLimite).toEqual(["WEGE3"]);
  });

  it("não conta acerto de cache como busca nova", () => {
    const plano = planejarBuscasSetor({
      tickersPendentes: ["AAAA3", "BBBB3", "CCCC3"],
      tickersComCache: ["AAAA3"],
    });

    expect(plano.buscarAgora).toEqual(["BBBB3", "CCCC3"]);
    expect(plano.adiadosPorLimite).toEqual([]);
  });
});

describe("escolherTickerExato", () => {
  it("aceita só PETR4 quando a busca devolve PETR3 e PETR4", () => {
    const results = [
      { symbol: "PETR3", sector: "Energy Minerals" },
      { symbol: "PETR4", sector: "Energy Minerals" },
    ];

    expect(escolherTickerExato(results, "PETR4")?.symbol).toBe("PETR4");
    expect(setorDaBuscaExata(results, "PETR4")).toBe("Energy Minerals");
    expect(escolherTickerExato(results, "PETR4")?.symbol).not.toBe("PETR3");
  });

  it("recusa o resultado quando o único ticker devolvido é outro", () => {
    const results = [{ symbol: "PETR3", sector: "Energy Minerals" }];

    expect(escolherTickerExato(results, "PETR4")).toBeNull();
    expect(setorDaBuscaExata(results, "PETR4")).toBeNull();
  });
});

describe("podeAbrirPaginaAtivo", () => {
  it("abre papel da carteira ou da watchlist mesmo sem cache da lista", () => {
    expect(
      podeAbrirPaginaAtivo({
        ticker: "PETR4",
        naCarteira: true,
        naWatchlist: false,
        tickersListaEmCache: null,
      }),
    ).toBe(true);
    expect(
      podeAbrirPaginaAtivo({
        ticker: "WEGE3",
        naCarteira: false,
        naWatchlist: true,
        tickersListaEmCache: null,
      }),
    ).toBe(true);
  });

  it("abre papel da lista em cache e recusa o restante", () => {
    expect(
      podeAbrirPaginaAtivo({
        ticker: "MGLU3",
        naCarteira: false,
        naWatchlist: false,
        tickersListaEmCache: ["PETR4", "MGLU3"],
      }),
    ).toBe(true);
    expect(
      podeAbrirPaginaAtivo({
        ticker: "AAAA3",
        naCarteira: false,
        naWatchlist: false,
        tickersListaEmCache: ["PETR4", "MGLU3"],
      }),
    ).toBe(false);
  });

  it("sem cache da lista, vale só carteira e watchlist", () => {
    expect(
      podeAbrirPaginaAtivo({
        ticker: "MGLU3",
        naCarteira: false,
        naWatchlist: false,
        tickersListaEmCache: null,
      }),
    ).toBe(false);
  });
});
