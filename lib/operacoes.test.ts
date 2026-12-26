import { describe, expect, it } from "vitest";
import {
  calcularCarteira,
  carteiraSemOperacao,
  OperacaoSaldoError,
  type Operacao,
} from "./operacoes";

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

describe("calcularCarteira", () => {
  it("calcula quantidade e preço médio de uma compra", () => {
    const carteira = calcularCarteira([
      op({ tipo: "compra", quantidade: 100, preco: 10 }),
    ]);

    expect(carteira.posicoes).toEqual([
      { ticker: "PETR4", quantity: 100, averagePrice: 10 },
    ]);
    expect(carteira.realizado).toBe(0);
  });

  it("recalcula o preço médio ponderado em várias compras", () => {
    const carteira = calcularCarteira([
      op({ id: "1", tipo: "compra", quantidade: 100, preco: 10 }),
      op({
        id: "2",
        tipo: "compra",
        quantidade: 100,
        preco: 20,
        data: "2026-01-11",
        createdAt: "2026-01-11T12:00:00.000Z",
      }),
    ]);

    expect(carteira.posicoes).toEqual([
      { ticker: "PETR4", quantity: 200, averagePrice: 15 },
    ]);
    expect(carteira.realizado).toBe(0);
  });

  it("na venda parcial reduz a quantidade e mantém o preço médio", () => {
    const carteira = calcularCarteira([
      op({ id: "1", tipo: "compra", quantidade: 100, preco: 10 }),
      op({
        id: "2",
        tipo: "compra",
        quantidade: 100,
        preco: 20,
        data: "2026-01-11",
        createdAt: "2026-01-11T12:00:00.000Z",
      }),
      op({
        id: "3",
        tipo: "venda",
        quantidade: 50,
        preco: 18,
        data: "2026-01-12",
        createdAt: "2026-01-12T12:00:00.000Z",
      }),
    ]);

    expect(carteira.posicoes).toEqual([
      { ticker: "PETR4", quantity: 150, averagePrice: 15 },
    ]);
    expect(carteira.realizado).toBe(150);
  });

  it("na venda total zera a posição e realiza o resultado", () => {
    const carteira = calcularCarteira([
      op({ id: "1", tipo: "compra", quantidade: 100, preco: 10 }),
      op({
        id: "2",
        tipo: "venda",
        quantidade: 100,
        preco: 12,
        data: "2026-01-11",
        createdAt: "2026-01-11T12:00:00.000Z",
      }),
    ]);

    expect(carteira.posicoes).toEqual([]);
    expect(carteira.realizado).toBe(200);
  });

  it("recusa venda maior que o saldo", () => {
    expect(() =>
      calcularCarteira([
        op({ id: "1", tipo: "compra", quantidade: 10, preco: 10 }),
        op({
          id: "2",
          tipo: "venda",
          quantidade: 11,
          preco: 12,
          data: "2026-01-11",
          createdAt: "2026-01-11T12:00:00.000Z",
        }),
      ]),
    ).toThrow(OperacaoSaldoError);
  });

  it("ordena por data mesmo quando a lista chega fora de ordem", () => {
    const carteira = calcularCarteira([
      op({
        id: "2",
        tipo: "venda",
        quantidade: 40,
        preco: 12,
        data: "2026-01-12",
        createdAt: "2026-01-12T12:00:00.000Z",
      }),
      op({
        id: "1",
        tipo: "compra",
        quantidade: 100,
        preco: 10,
        data: "2026-01-10",
        createdAt: "2026-01-10T12:00:00.000Z",
      }),
    ]);

    expect(carteira.posicoes).toEqual([
      { ticker: "PETR4", quantity: 60, averagePrice: 10 },
    ]);
    expect(carteira.realizado).toBe(80);
  });

  it("recusa venda antiga que estoura o saldo daquela data", () => {
    expect(() =>
      calcularCarteira([
        op({
          id: "1",
          tipo: "compra",
          quantidade: 10,
          preco: 10,
          data: "2026-01-10",
          createdAt: "2026-01-10T12:00:00.000Z",
        }),
        op({
          id: "3",
          tipo: "compra",
          quantidade: 50,
          preco: 11,
          data: "2026-01-20",
          createdAt: "2026-01-20T12:00:00.000Z",
        }),
        op({
          id: "2",
          tipo: "venda",
          quantidade: 20,
          preco: 12,
          data: "2026-01-15",
          createdAt: "2026-01-21T12:00:00.000Z",
        }),
      ]),
    ).toThrow(OperacaoSaldoError);
  });

  it("compara createdAt pelo instante, não pelo texto", () => {
    const carteira = calcularCarteira([
      op({
        id: "b",
        tipo: "venda",
        quantidade: 10,
        preco: 12,
        data: "2026-01-10",
        createdAt: "2026-01-10T12:00:00+00:00",
      }),
      op({
        id: "a",
        tipo: "compra",
        quantidade: 10,
        preco: 10,
        data: "2026-01-10",
        createdAt: "2026-01-10T12:00:00.000Z",
      }),
    ]);

    expect(carteira.posicoes).toEqual([]);
    expect(carteira.realizado).toBe(20);
  });
});

describe("carteiraSemOperacao", () => {
  it("recusa excluir a compra que sustenta uma venda posterior", () => {
    expect(() =>
      carteiraSemOperacao(
        [
          op({ id: "compra", tipo: "compra", quantidade: 10, preco: 10 }),
          op({
            id: "venda",
            tipo: "venda",
            quantidade: 10,
            preco: 12,
            data: "2026-01-11",
            createdAt: "2026-01-11T12:00:00.000Z",
          }),
        ],
        "compra",
      ),
    ).toThrow(OperacaoSaldoError);
  });

  it("permite excluir a venda e devolve a posição", () => {
    const carteira = carteiraSemOperacao(
      [
        op({ id: "compra", tipo: "compra", quantidade: 10, preco: 10 }),
        op({
          id: "venda",
          tipo: "venda",
          quantidade: 4,
          preco: 12,
          data: "2026-01-11",
          createdAt: "2026-01-11T12:00:00.000Z",
        }),
      ],
      "venda",
    );

    expect(carteira.posicoes).toEqual([
      { ticker: "PETR4", quantity: 10, averagePrice: 10 },
    ]);
    expect(carteira.realizado).toBe(0);
  });
});
