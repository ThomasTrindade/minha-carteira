import { describe, expect, it } from "vitest";
import {
  alocacaoPorAtivo,
  notaSemCotacao,
  resultadosAnalise,
  serieValorInvestido,
  totaisProventos,
} from "./analise";
import type { Operacao } from "./operacoes";
import type { Position } from "./portfolio";
import type { Provento } from "./proventos";

function op(
  partial: Partial<Operacao> &
    Pick<Operacao, "tipo" | "quantidade" | "preco">,
): Operacao {
  return {
    id: partial.id ?? "1",
    ticker: partial.ticker ?? "PETR4",
    tipo: partial.tipo,
    quantidade: partial.quantidade,
    preco: partial.preco,
    data: partial.data ?? "2026-01-10",
    createdAt: partial.createdAt ?? "2026-01-10T12:00:00.000Z",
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

describe("alocacaoPorAtivo", () => {
  it("usa o valor de mercado só das posições com cotação", () => {
    const alocacao = alocacaoPorAtivo([
      position({ ticker: "PETR4", quantity: 10, quote: 20 }),
      position({ ticker: "VALE3", quantity: 5, quote: 40 }),
      position({ ticker: "WEGE3", quantity: 8, quote: null }),
    ]);

    expect(alocacao.semCotacao).toBe(1);
    expect(alocacao.total).toBe(400);
    expect(alocacao.fatias).toEqual([
      { ticker: "PETR4", valor: 200, percentual: 0.5 },
      { ticker: "VALE3", valor: 200, percentual: 0.5 },
    ]);
  });

  it("deixa a pizza vazia quando nenhuma posição tem cotação", () => {
    const alocacao = alocacaoPorAtivo([
      position({ ticker: "PETR4", quote: null }),
    ]);

    expect(alocacao.fatias).toEqual([]);
    expect(alocacao.total).toBe(0);
    expect(alocacao.semCotacao).toBe(1);
  });

  it("não inventa fatia com cotação inválida", () => {
    const alocacao = alocacaoPorAtivo([
      position({ ticker: "PETR4", quantity: 10, quote: 20 }),
      position({ ticker: "WEGE3", quantity: 100, quote: 0 }),
      position({ ticker: "VALE3", quantity: 50, quote: Number.NaN }),
    ]);

    expect(alocacao.fatias.map((fatia) => fatia.ticker)).toEqual(["PETR4"]);
    expect(alocacao.total).toBe(200);
    expect(alocacao.semCotacao).toBe(2);
  });
});

describe("serieValorInvestido", () => {
  it("sobe o custo na compra", () => {
    expect(
      serieValorInvestido([
        op({ tipo: "compra", quantidade: 100, preco: 10 }),
      ]),
    ).toEqual([{ data: "2026-01-10", valor: 1000 }]);
  });

  it("na venda parcial subtrai o custo, não o preço de venda", () => {
    const serie = serieValorInvestido([
      op({ id: "1", tipo: "compra", quantidade: 100, preco: 10 }),
      op({
        id: "2",
        tipo: "venda",
        quantidade: 40,
        preco: 18,
        data: "2026-01-12",
        createdAt: "2026-01-12T12:00:00.000Z",
      }),
    ]);

    expect(serie).toEqual([
      { data: "2026-01-10", valor: 1000 },
      { data: "2026-01-12", valor: 600 },
    ]);
    expect(serie.at(-1)?.valor).not.toBe(1000 - 40 * 18);
  });

  it("na venda total zera o valor investido", () => {
    const serie = serieValorInvestido([
      op({ id: "1", tipo: "compra", quantidade: 50, preco: 20 }),
      op({
        id: "2",
        tipo: "venda",
        quantidade: 50,
        preco: 25,
        data: "2026-02-01",
        createdAt: "2026-02-01T12:00:00.000Z",
      }),
    ]);

    expect(serie.at(-1)).toEqual({ data: "2026-02-01", valor: 0 });
  });

  it("no mesmo dia guarda só o custo depois da última operação", () => {
    const serie = serieValorInvestido([
      op({ id: "1", tipo: "compra", quantidade: 10, preco: 10 }),
      op({
        id: "2",
        tipo: "compra",
        quantidade: 10,
        preco: 20,
        createdAt: "2026-01-10T13:00:00.000Z",
      }),
    ]);

    expect(serie).toEqual([{ data: "2026-01-10", valor: 300 }]);
  });
});

describe("totaisProventos", () => {
  it("soma por ativo e no ano informado", () => {
    const totais = totaisProventos(
      [
        provento({ ticker: "PETR4", valor: 10, data: "2026-03-01" }),
        provento({
          id: "p2",
          ticker: "PETR4",
          valor: 5.5,
          data: "2025-12-20",
        }),
        provento({
          id: "p3",
          ticker: "VALE3",
          valor: 7,
          data: "2026-01-15",
        }),
      ],
      2026,
    );

    expect(totais.total).toBe(22.5);
    expect(totais.noAno).toBe(17);
    expect(totais.porAtivo).toEqual([
      { ticker: "PETR4", total: 15.5, noAno: 10 },
      { ticker: "VALE3", total: 7, noAno: 7 },
    ]);
  });
});

describe("resultadosAnalise", () => {
  it("separa realizado, não realizado e a linha com proventos", () => {
    const resultado = resultadosAnalise(
      [position({ ticker: "PETR4", quantity: 10, averagePrice: 10, quote: 12 })],
      30,
      8,
    );

    expect(resultado.naoRealizado).toBe(20);
    expect(resultado.realizado).toBe(30);
    expect(resultado.resultado).toBe(50);
    expect(resultado.proventos).toBe(8);
    expect(resultado.comProventos).toBe(58);
    expect(resultado.rentabilidade).toBe(0.2);
    expect(resultado.rentabilidadeComProventos).toBe(0.58);
  });
});

describe("notaSemCotacao", () => {
  it("monta o texto da nota", () => {
    expect(notaSemCotacao(0)).toBeNull();
    expect(notaSemCotacao(1)).toBe("1 posição sem cotação");
    expect(notaSemCotacao(3)).toBe("3 posições sem cotação");
  });
});
