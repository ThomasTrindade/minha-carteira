import { describe, expect, it } from "vitest";
import {
  compararAtivoComIbov,
  emPregaoIbov,
  formatHoraDado,
  instanteDoDado,
  revalidateCotacaoIbovSegundos,
  type PontoFechamento,
} from "./ibov-regras";

function emSaoPaulo(isoLocal: string) {
  return new Date(`${isoLocal}-03:00`);
}

function ponto(date: string, close: number): PontoFechamento {
  return { date, close };
}

describe("emPregaoIbov", () => {
  it("fica fora no fim de semana", () => {
    expect(emPregaoIbov(emSaoPaulo("2026-12-26T12:00:00"))).toBe(false);
    expect(emPregaoIbov(emSaoPaulo("2026-12-27T12:00:00"))).toBe(false);
  });

  it("fica fora às 9h59 e às 18h, e dentro às 10h e às 17h59", () => {
    expect(emPregaoIbov(emSaoPaulo("2026-12-28T09:59:00"))).toBe(false);
    expect(emPregaoIbov(emSaoPaulo("2026-12-28T10:00:00"))).toBe(true);
    expect(emPregaoIbov(emSaoPaulo("2026-12-28T17:59:00"))).toBe(true);
    expect(emPregaoIbov(emSaoPaulo("2026-12-28T18:00:00"))).toBe(false);
  });
});

describe("revalidateCotacaoIbovSegundos", () => {
  it("usa 1 hora no pregão, inclusive às 10h", () => {
    expect(revalidateCotacaoIbovSegundos(emSaoPaulo("2026-12-28T10:00:00"))).toBe(
      3600,
    );
  });

  it("na sexta 18h, no sábado e no domingo usa 6 horas", () => {
    expect(revalidateCotacaoIbovSegundos(emSaoPaulo("2026-12-25T18:00:00"))).toBe(
      6 * 3600,
    );
    expect(revalidateCotacaoIbovSegundos(emSaoPaulo("2026-12-26T12:00:00"))).toBe(
      6 * 3600,
    );
    expect(revalidateCotacaoIbovSegundos(emSaoPaulo("2026-12-27T12:00:00"))).toBe(
      6 * 3600,
    );
  });

  it("às 9h59 usa o tempo até a abertura das 10h", () => {
    expect(revalidateCotacaoIbovSegundos(emSaoPaulo("2026-12-28T09:59:00"))).toBe(
      60,
    );
  });
});

describe("compararAtivoComIbov", () => {
  it("normaliza as duas séries em base 100 no primeiro pregão em comum", () => {
    const comparacao = compararAtivoComIbov(
      [ponto("2026-12-18", 20), ponto("2026-12-19", 22), ponto("2026-12-22", 21)],
      [
        ponto("2026-12-18", 100000),
        ponto("2026-12-19", 110000),
        ponto("2026-12-22", 105000),
      ],
    );

    expect(comparacao).not.toBeNull();
    expect(comparacao?.pontos[0]).toMatchObject({
      date: "2026-12-18",
      ativoBase100: 100,
      ibovBase100: 100,
    });
    expect(comparacao?.pontos[1]?.ativoBase100).toBeCloseTo(110);
    expect(comparacao?.pontos[1]?.ibovBase100).toBeCloseTo(110);
    expect(comparacao?.pontos[2]?.ativoBase100).toBeCloseTo(105);
    expect(comparacao?.pontos[2]?.ibovBase100).toBeCloseTo(105);
    expect(comparacao?.diferencaFinalPp).toBeCloseTo(0);
  });

  it("alinha só as datas presentes nas duas séries quando há buracos", () => {
    const comparacao = compararAtivoComIbov(
      [
        ponto("2026-12-18", 20),
        ponto("2026-12-19", 21),
        ponto("2026-12-22", 22),
      ],
      [
        ponto("2026-12-17", 99000),
        ponto("2026-12-18", 100000),
        ponto("2026-12-22", 102000),
        ponto("2026-12-23", 103000),
      ],
    );

    expect(comparacao?.pontos.map((item) => item.date)).toEqual([
      "2026-12-18",
      "2026-12-22",
    ]);
    expect(comparacao?.primeiroPregao).toBe("2026-12-18");
    expect(comparacao?.pontos[0]?.ativoBase100).toBe(100);
    expect(comparacao?.pontos[0]?.ibovBase100).toBe(100);
    expect(comparacao?.diferencaFinalPp).toBeCloseTo(8);
  });

  it("devolve nulo para série vazia ou de um ponto", () => {
    expect(compararAtivoComIbov([], [ponto("2026-12-18", 100000)])).toBeNull();
    expect(
      compararAtivoComIbov([ponto("2026-12-18", 20)], [ponto("2026-12-18", 100000)]),
    ).toBeNull();
    expect(
      compararAtivoComIbov(
        [ponto("2026-12-18", 20), ponto("2026-12-19", 21)],
        [ponto("2026-12-22", 100000)],
      ),
    ).toBeNull();
  });
});

describe("instanteDoDado", () => {
  it("prefere regularMarketTime e cai no Date do 200", () => {
    expect(
      instanteDoDado("2026-12-22T20:30:00.000Z", "Mon, 28 Dec 2026 03:04:11 GMT")
        ?.toISOString(),
    ).toBe("2026-12-22T20:30:00.000Z");
    expect(
      instanteDoDado(null, "Mon, 28 Dec 2026 03:04:11 GMT")?.toISOString(),
    ).toBe("2026-12-28T03:04:11.000Z");
  });

  it("marca hora indisponível quando não há instante confiável", () => {
    expect(instanteDoDado(null, null)).toBeNull();
    expect(instanteDoDado("data-invalida", "também-inválida")).toBeNull();
    expect(formatHoraDado(null)).toBe("hora indisponível");
  });
});
