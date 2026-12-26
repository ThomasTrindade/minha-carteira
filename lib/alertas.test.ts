import { describe, expect, it } from "vitest";
import {
  alertaAtingiuAlvo,
  alertasPendentes,
  estadoAlerta,
  labelEstadoAlerta,
  quotesFromQuotedItems,
} from "./alertas";

describe("alertaAtingiuAlvo", () => {
  it("dispara acima só quando a cotação passa do alvo", () => {
    expect(alertaAtingiuAlvo("acima", 30, 30.01)).toBe(true);
  });

  it("dispara abaixo só quando a cotação fica abaixo do alvo", () => {
    expect(alertaAtingiuAlvo("abaixo", 30, 29.99)).toBe(true);
  });

  it("não dispara quando a cotação é igual ao alvo", () => {
    expect(alertaAtingiuAlvo("acima", 30, 30)).toBe(false);
    expect(alertaAtingiuAlvo("abaixo", 30, 30)).toBe(false);
  });

  it("não dispara quando a cotação é nula", () => {
    expect(alertaAtingiuAlvo("acima", 30, null)).toBe(false);
    expect(alertaAtingiuAlvo("abaixo", 30, null)).toBe(false);
  });
});

describe("alertasPendentes", () => {
  const alertaAcima = {
    id: "1",
    ticker: "PETR4",
    condicao: "acima" as const,
    precoAlvo: 30,
    ativo: true,
  };

  it("ignora alerta pausado, cotação nula e ticker sem cotação na carga", () => {
    expect(
      alertasPendentes(
        [
          { ...alertaAcima, ativo: false },
          { ...alertaAcima, id: "2", ticker: "VALE3" },
          { ...alertaAcima, id: "3", ticker: "WEGE3" },
        ],
        { PETR4: 40, VALE3: null },
      ),
    ).toEqual([]);
  });

  it("marca só o alerta ativo cuja cotação já passou do alvo", () => {
    expect(
      alertasPendentes([alertaAcima], { PETR4: 31 }),
    ).toEqual([alertaAcima]);
  });
});

describe("estadoAlerta", () => {
  it("classifica vigiando, pausado e disparado", () => {
    expect(estadoAlerta(true, null)).toBe("vigiando");
    expect(estadoAlerta(false, null)).toBe("pausado");
    expect(estadoAlerta(false, "2026-12-26T12:00:00.000Z")).toBe("disparado");
    expect(labelEstadoAlerta("vigiando")).toBe("Vigiando");
    expect(labelEstadoAlerta("pausado")).toBe("Pausado");
    expect(labelEstadoAlerta("disparado", "26/12/2026 09:00")).toBe(
      "Disparado em 26/12/2026 09:00",
    );
  });
});

describe("quotesFromQuotedItems", () => {
  it("preserva Sem cotação como nulo", () => {
    expect(
      quotesFromQuotedItems([
        { ticker: "PETR4", quote: 32.5 },
        { ticker: "VALE3", quote: null },
      ]),
    ).toEqual({ PETR4: 32.5, VALE3: null });
  });
});
