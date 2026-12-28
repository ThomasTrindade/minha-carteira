import { razaoDaVariacaoBrapi } from "./graficos";
import { formatPercent } from "./portfolio";

export const FUSO_MERCADO = "America/Sao_Paulo";
export const IBOV_SYMBOL = "^BVSP";
export const COTACAO_PREGAO_SEGUNDOS = 3600;
export const COTACAO_FORA_MAX_SEGUNDOS = 6 * 3600;
export const HISTORICO_IBOV_SEGUNDOS = 6 * 3600;

const ABERTURA_MINUTOS = 10 * 60;
const FECHAMENTO_MINUTOS = 18 * 60;
const DAY_PATTERN = /^\d{4}-\d{2}-\d{2}$/;

const pontosFormatter = new Intl.NumberFormat("pt-BR", {
  minimumFractionDigits: 2,
  maximumFractionDigits: 2,
});

const pontosPercentuaisFormatter = new Intl.NumberFormat("pt-BR", {
  signDisplay: "exceptZero",
  minimumFractionDigits: 2,
  maximumFractionDigits: 2,
});

const horaFormatter = new Intl.DateTimeFormat("pt-BR", {
  timeZone: FUSO_MERCADO,
  hour: "2-digit",
  minute: "2-digit",
  hourCycle: "h23",
});

const dataCurtaFormatter = new Intl.DateTimeFormat("pt-BR", {
  timeZone: "UTC",
});

export type PontoFechamento = {
  date: string;
  close: number;
};

export type PontoComparacao = {
  date: string;
  ativo: number;
  ibov: number;
  ativoBase100: number;
  ibovBase100: number;
};

export type ComparacaoIbov = {
  pontos: PontoComparacao[];
  primeiroPregao: string;
  ultimoPregao: string;
  diferencaFinalPp: number;
};

type PartesSaoPaulo = {
  weekday: string;
  year: number;
  month: number;
  day: number;
  hour: number;
  minute: number;
  second: number;
};

function partesSaoPaulo(date: Date): PartesSaoPaulo {
  const parts = new Intl.DateTimeFormat("en-US", {
    timeZone: FUSO_MERCADO,
    weekday: "short",
    year: "numeric",
    month: "2-digit",
    day: "2-digit",
    hour: "2-digit",
    minute: "2-digit",
    second: "2-digit",
    hourCycle: "h23",
  }).formatToParts(date);

  const read = (type: Intl.DateTimeFormatPartTypes) =>
    parts.find((part) => part.type === type)?.value ?? "";

  return {
    weekday: read("weekday"),
    year: Number(read("year")),
    month: Number(read("month")),
    day: Number(read("day")),
    hour: Number(read("hour")),
    minute: Number(read("minute")),
    second: Number(read("second")),
  };
}

function diaUtil(weekday: string) {
  return weekday !== "Sat" && weekday !== "Sun";
}

function minutosDoDia(partes: PartesSaoPaulo) {
  return partes.hour * 60 + partes.minute;
}

function instanteSaoPaulo(
  year: number,
  month: number,
  day: number,
  hour: number,
  minute: number,
  second = 0,
) {
  let candidate = new Date(Date.UTC(year, month - 1, day, hour + 3, minute, second));

  for (let attempt = 0; attempt < 4; attempt += 1) {
    const partes = partesSaoPaulo(candidate);
    const wanted = Date.UTC(year, month - 1, day, hour, minute, second);
    const got = Date.UTC(
      partes.year,
      partes.month - 1,
      partes.day,
      partes.hour,
      partes.minute,
      partes.second,
    );
    const delta = wanted - got;

    if (delta === 0) {
      return candidate;
    }

    candidate = new Date(candidate.getTime() + delta);
  }

  return candidate;
}

function proximaAberturaMs(now: Date) {
  const hoje = partesSaoPaulo(now);
  const meioDiaHoje = instanteSaoPaulo(hoje.year, hoje.month, hoje.day, 12, 0);

  for (let add = 0; add < 8; add += 1) {
    const cursor = partesSaoPaulo(
      new Date(meioDiaHoje.getTime() + add * 24 * 60 * 60 * 1000),
    );

    if (!diaUtil(cursor.weekday)) {
      continue;
    }

    const abertura = instanteSaoPaulo(cursor.year, cursor.month, cursor.day, 10, 0);

    if (abertura.getTime() > now.getTime()) {
      return abertura.getTime();
    }
  }

  return now.getTime() + COTACAO_FORA_MAX_SEGUNDOS * 1000;
}

export function emPregaoIbov(now: Date) {
  const partes = partesSaoPaulo(now);

  if (!diaUtil(partes.weekday)) {
    return false;
  }

  const minutos = minutosDoDia(partes);
  return minutos >= ABERTURA_MINUTOS && minutos < FECHAMENTO_MINUTOS;
}

export function revalidateCotacaoIbovSegundos(now: Date) {
  if (emPregaoIbov(now)) {
    return COTACAO_PREGAO_SEGUNDOS;
  }

  const ateAbertura = Math.max(
    1,
    Math.ceil((proximaAberturaMs(now) - now.getTime()) / 1000),
  );

  return Math.min(COTACAO_FORA_MAX_SEGUNDOS, ateAbertura);
}

export function instanteDoDado(
  regularMarketTime: unknown,
  dateHeader: string | null,
): Date | null {
  if (typeof regularMarketTime === "string" && regularMarketTime.trim()) {
    const parsed = Date.parse(regularMarketTime);

    if (Number.isFinite(parsed)) {
      return new Date(parsed);
    }
  }

  if (typeof regularMarketTime === "number" && Number.isFinite(regularMarketTime)) {
    const millis =
      regularMarketTime > 1e12 ? regularMarketTime : regularMarketTime * 1000;
    const date = new Date(millis);

    if (!Number.isNaN(date.getTime())) {
      return date;
    }
  }

  if (dateHeader) {
    const parsed = Date.parse(dateHeader);

    if (Number.isFinite(parsed)) {
      return new Date(parsed);
    }
  }

  return null;
}

export function formatHoraDado(instante: Date | null) {
  if (!instante || Number.isNaN(instante.getTime())) {
    return "hora indisponível";
  }

  return horaFormatter.format(instante);
}

export function formatPontosIbov(value: number) {
  return `${pontosFormatter.format(value)} pontos`;
}

export function formatPontosPercentuais(value: number) {
  return `${pontosPercentuaisFormatter.format(value)} p.p.`;
}

export function rotuloVariacaoDia(dayChange: number | null) {
  if (dayChange === null || !Number.isFinite(dayChange)) {
    return "Sem variação";
  }

  if (dayChange > 0) {
    return "Alta";
  }

  if (dayChange < 0) {
    return "Baixa";
  }

  return "Zero";
}

export function textoVariacaoDia(dayChange: number | null) {
  if (dayChange === null || !Number.isFinite(dayChange)) {
    return "Sem variação";
  }

  return `${formatPercent(dayChange)} ${rotuloVariacaoDia(dayChange)}`;
}

export function textoAtualizadoIbov(instante: Date | null) {
  return `Atualizado às ${formatHoraDado(instante)}, atraso de até 30 min`;
}

export function origemPeloCabecalhoDate(
  dateHeader: string | null,
  agoraMs: number,
): "brapi" | "cache" {
  if (!dateHeader) {
    return "brapi";
  }

  const instant = Date.parse(dateHeader);

  if (!Number.isFinite(instant)) {
    return "brapi";
  }

  return agoraMs - instant > 5_000 ? "cache" : "brapi";
}

export function razaoVariacaoIbov(value: unknown) {
  return razaoDaVariacaoBrapi(value);
}

function fechamentoValido(ponto: PontoFechamento) {
  return (
    DAY_PATTERN.test(ponto.date) &&
    typeof ponto.close === "number" &&
    Number.isFinite(ponto.close) &&
    ponto.close > 0
  );
}

export function serieFechamentos(
  pontos: PontoFechamento[],
): PontoFechamento[] {
  const byDay = new Map<string, PontoFechamento>();

  for (const ponto of pontos) {
    if (!fechamentoValido(ponto)) {
      continue;
    }

    byDay.set(ponto.date, ponto);
  }

  return [...byDay.values()].sort((left, right) =>
    left.date.localeCompare(right.date),
  );
}

export function compararAtivoComIbov(
  ativo: PontoFechamento[],
  ibov: PontoFechamento[],
): ComparacaoIbov | null {
  const ativoPorDia = new Map(
    serieFechamentos(ativo).map((ponto) => [ponto.date, ponto.close]),
  );
  const ibovPorDia = new Map(
    serieFechamentos(ibov).map((ponto) => [ponto.date, ponto.close]),
  );
  const datas = [...ativoPorDia.keys()]
    .filter((date) => ibovPorDia.has(date))
    .sort((left, right) => left.localeCompare(right));

  if (datas.length < 2) {
    return null;
  }

  const primeiro = datas[0];
  const ativoBase = ativoPorDia.get(primeiro);
  const ibovBase = ibovPorDia.get(primeiro);

  if (
    !primeiro ||
    ativoBase === undefined ||
    ibovBase === undefined ||
    ativoBase <= 0 ||
    ibovBase <= 0
  ) {
    return null;
  }

  const pontos = datas.map((date) => {
    const ativoClose = ativoPorDia.get(date) ?? 0;
    const ibovClose = ibovPorDia.get(date) ?? 0;

    return {
      date,
      ativo: ativoClose,
      ibov: ibovClose,
      ativoBase100: (ativoClose / ativoBase) * 100,
      ibovBase100: (ibovClose / ibovBase) * 100,
    };
  });
  const ultimo = pontos[pontos.length - 1];

  if (!ultimo) {
    return null;
  }

  return {
    pontos,
    primeiroPregao: primeiro,
    ultimoPregao: ultimo.date,
    diferencaFinalPp: ultimo.ativoBase100 - ultimo.ibovBase100,
  };
}

export function formatPregao(date: string) {
  return dataCurtaFormatter.format(new Date(`${date}T00:00:00.000Z`));
}

export function resumoComparacaoIbov(
  ticker: string,
  comparacao: ComparacaoIbov,
) {
  const ultimo = comparacao.pontos[comparacao.pontos.length - 1];

  if (!ultimo) {
    return "Comparação com o Ibovespa indisponível.";
  }

  return (
    `Ativo vs. Ibovespa nos últimos 3 meses, base 100 em ${formatPregao(comparacao.primeiroPregao)}. ` +
    `No último pregão em comum, ${ticker} está em ${pontosFormatter.format(ultimo.ativoBase100)} ` +
    `e o Ibovespa em ${pontosFormatter.format(ultimo.ibovBase100)}. ` +
    `Diferença final: ${formatPontosPercentuais(comparacao.diferencaFinalPp)}`
  );
}
