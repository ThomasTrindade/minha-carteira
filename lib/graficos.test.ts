import { describe, expect, it } from "vitest";
import {
  dadosResultadoPorAtivo,
  dadosTreemap,
  percentualModoTreemap,
  razaoDaVariacaoBrapi,
  serieProventosPorMes,
  textoModoTreemap,
} from "./graficos";
import { formatPercent, formatResult, type Position } from "./portfolio";
import type { Provento } from "./proventos";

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

function provento(
  partial: Partial<Provento> & Pick<Provento, "ticker" | "valor" | "data">,
): Provento {
  return {
    id: partial.id ?? "p1",
    ticker: partial.ticker,
    tipo: partial.tipo ?? "dividendo",
    valor: partial.valor,
    data: partial.data,
    createdAt: partial.createdAt ?? `${partial.data}T12:00:00.000Z`,
  };
}

describe("razaoDaVariacaoBrapi", () => {
  it("converte o percentual da brapi para razão", () => {
    expect(razaoDaVariacaoBrapi(-1.39)).toBe(-0.0139);
    expect(razaoDaVariacaoBrapi(0)).toBe(0);
  });

  it("ignora valor ausente ou inválido", () => {
    expect(razaoDaVariacaoBrapi(undefined)).toBeNull();
    expect(razaoDaVariacaoBrapi(Number.NaN)).toBeNull();
  });
});

describe("dadosTreemap", () => {
  it("devolve série vazia quando não há posição", () => {
    expect(dadosTreemap([])).toEqual({
      blocos: [],
      total: 0,
      semCotacao: 0,
    });
  });

  it("monta um bloco com um único ativo cotado", () => {
    const treemap = dadosTreemap([
      position({
        ticker: "PETR4",
        quantity: 10,
        averagePrice: 10,
        quote: 12,
        dayChange: -0.0139,
      }),
    ]);

    expect(treemap.semCotacao).toBe(0);
    expect(treemap.total).toBe(120);
    expect(treemap.blocos).toEqual([
      {
        ticker: "PETR4",
        valor: 120,
        percentual: 1,
        resultado: 20,
        variacaoResultado: 0.2,
        variacaoDia: -0.0139,
      },
    ]);
  });

  it("deixa de fora o ativo sem cotação", () => {
    const treemap = dadosTreemap([
      position({ ticker: "PETR4", quantity: 10, quote: 20 }),
      position({ ticker: "WEGE3", quantity: 8, quote: null, dayChange: null }),
    ]);

    expect(treemap.semCotacao).toBe(1);
    expect(treemap.blocos.map((bloco) => bloco.ticker)).toEqual(["PETR4"]);
    expect(treemap.total).toBe(200);
  });

  it("mantém o bloco cotado sem variação do dia", () => {
    const treemap = dadosTreemap([
      position({ ticker: "VALE3", quote: 15, dayChange: null }),
    ]);

    expect(treemap.blocos[0]?.variacaoDia).toBeNull();
    expect(textoModoTreemap(treemap.blocos[0]!, "dia")).toBe(
      "Sem variação do dia",
    );
    expect(percentualModoTreemap(treemap.blocos[0]!, "dia")).toBe(
      "Sem variação do dia",
    );
  });

  it("mostra percentual com sinal nos dois modos", () => {
    const bloco = dadosTreemap([
      position({
        ticker: "PETR4",
        quantity: 10,
        averagePrice: 10,
        quote: 12,
        dayChange: -0.0139,
      }),
    ]).blocos[0]!;

    expect(percentualModoTreemap(bloco, "resultado")).toBe(formatPercent(0.2));
    expect(percentualModoTreemap(bloco, "dia")).toBe(formatPercent(-0.0139));
  });
});

describe("dadosResultadoPorAtivo", () => {
  it("devolve série vazia quando não há posição", () => {
    expect(dadosResultadoPorAtivo([])).toEqual([]);
  });

  it("monta a barra de um único ativo", () => {
    expect(
      dadosResultadoPorAtivo([
        position({
          ticker: "PETR4",
          quantity: 10,
          averagePrice: 10,
          quote: 12,
        }),
      ]),
    ).toEqual([
      {
        ticker: "PETR4",
        resultado: 20,
        rotulo: "Lucro",
        texto: `${formatResult(20)} Lucro`,
      },
    ]);
  });

  it("omite ativo sem cotação e ordena lucro antes do prejuízo", () => {
    const barras = dadosResultadoPorAtivo([
      position({
        ticker: "VALE3",
        quantity: 10,
        averagePrice: 20,
        quote: 15,
      }),
      position({ ticker: "WEGE3", quote: null }),
      position({
        ticker: "PETR4",
        quantity: 10,
        averagePrice: 10,
        quote: 12,
      }),
    ]);

    expect(barras.map((barra) => barra.ticker)).toEqual(["PETR4", "VALE3"]);
    expect(barras[1]?.rotulo).toBe("Prejuízo");
    expect(barras[1]?.texto).toBe(`${formatResult(-50)} Prejuízo`);
  });
});

describe("serieProventosPorMes", () => {
  it("preenche os 12 meses com zero quando não há lançamento", () => {
    const serie = serieProventosPorMes([], 2026);

    expect(serie.totalAno).toBe(0);
    expect(serie.pontos).toHaveLength(12);
    expect(serie.pontos.every((ponto) => ponto.valor === 0)).toBe(true);
    expect(serie.pontos[0]).toEqual({ mes: 1, rotulo: "jan", valor: 0 });
    expect(serie.pontos[11]).toEqual({ mes: 12, rotulo: "dez", valor: 0 });
  });

  it("soma o mês com lançamento e zera os meses sem lançamento", () => {
    const serie = serieProventosPorMes(
      [
        provento({ ticker: "PETR4", valor: 10, data: "2026-03-01" }),
        provento({
          id: "p2",
          ticker: "VALE3",
          valor: 5.5,
          data: "2026-03-20",
        }),
        provento({
          id: "p3",
          ticker: "PETR4",
          valor: 7,
          data: "2025-12-20",
        }),
      ],
      2026,
    );

    expect(serie.totalAno).toBe(15.5);
    expect(serie.pontos[2]).toEqual({ mes: 3, rotulo: "mar", valor: 15.5 });
    expect(serie.pontos[0]?.valor).toBe(0);
    expect(serie.pontos[11]?.valor).toBe(0);
  });
});
