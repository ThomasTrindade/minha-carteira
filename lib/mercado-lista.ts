import "server-only";

import {
  E2E_MOCK_BUSCA_SETOR,
  E2E_MOCK_LISTA_MERCADO,
  E2E_MOCK_LISTA_REQUESTED_AT,
  isE2eBrapiNetworkBlocked,
  isE2eMockBrapi,
} from "@/lib/e2e-mock";
import {
  instanteListaMercado,
  mapaSetorDaLista,
  notaLimiteBuscasSetor,
  parseListaTickersV2,
  planejarBuscasSetor,
  resolverSetorAtivo,
  setorDaBuscaExata,
  tickersSemSetorNaLista,
  SETOR_CACHE_SEGUNDOS,
  type ItemListaMercado,
} from "@/lib/mercado-lista-regras";
import {
  origemPeloCabecalhoDate,
  revalidateCotacaoIbovSegundos,
} from "@/lib/ibov-regras";
import { posicaoComCotacao } from "@/lib/analise";
import type { Position } from "@/lib/portfolio";
import { isValidTicker, normalizeTicker } from "@/lib/ticker";

const BRAPI_TICKERS_URL = "https://brapi.dev/api/v2/tickers";
const REQUEST_TIMEOUT_MS = 8_000;

export type ListaMercadoResult =
  | {
      status: "ok";
      itens: ItemListaMercado[];
      updatedAt: Date | null;
    }
  | { status: "unavailable" };

export type SetoresCarteiraResult =
  | {
      status: "ok";
      setorPorTicker: Record<string, string | null>;
      notaLimite: string | null;
    }
  | { status: "unavailable" };

type BrapiTickersResponse = {
  results?: unknown;
  requestedAt?: unknown;
};

function mercadoAoVivoLigado() {
  return process.env.MARKET_LIVE_ENABLED !== "false";
}

function logOrigem(origem: "brapi" | "cache", alvo: string) {
  console.info(`[brapi] mercado: ${alvo}, origem ${origem}`);
}

function logFalha(alvo: string, motivo: string) {
  console.error(`[brapi] mercado: ${alvo} falha ${motivo}`);
}

function sinalCacheApenas() {
  const controller = new AbortController();
  controller.abort();
  return controller.signal;
}

function cabecalhos(token: string) {
  return {
    Authorization: `Bearer ${token}`,
  };
}

function urlLista() {
  return (
    `${BRAPI_TICKERS_URL}?sortBy=volume&sortOrder=desc` +
    "&limit=100&type=stock"
  );
}

function urlBusca(ticker: string) {
  return (
    `${BRAPI_TICKERS_URL}?search=${encodeURIComponent(ticker)}` + "&limit=1"
  );
}

async function fetchTickers(
  url: string,
  token: string,
  revalidate: number | false,
  cacheOnly: boolean,
) {
  return fetch(url, {
    headers: cabecalhos(token),
    cache: "force-cache",
    next: { revalidate },
    signal: cacheOnly ? sinalCacheApenas() : AbortSignal.timeout(REQUEST_TIMEOUT_MS),
  });
}

async function lerCache(url: string, token: string) {
  try {
    const response = await fetchTickers(url, token, false, true);

    if (!response.ok) {
      return null;
    }

    return response;
  } catch {
    return null;
  }
}

function parseLista(
  payload: BrapiTickersResponse,
  dateHeader: string | null,
): ListaMercadoResult {
  const itens = parseListaTickersV2(payload.results);

  if (itens.length === 0) {
    return { status: "unavailable" };
  }

  return {
    status: "ok",
    itens,
    updatedAt: instanteListaMercado(payload.requestedAt, dateHeader),
  };
}

function listaMock(): ListaMercadoResult {
  return {
    status: "ok",
    itens: parseListaTickersV2(E2E_MOCK_LISTA_MERCADO),
    updatedAt: instanteListaMercado(E2E_MOCK_LISTA_REQUESTED_AT, null),
  };
}

async function listaDoCache(token: string): Promise<ListaMercadoResult> {
  const cached = await lerCache(urlLista(), token);

  if (!cached) {
    return { status: "unavailable" };
  }

  try {
    const parsed = parseLista(
      (await cached.json()) as BrapiTickersResponse,
      cached.headers.get("date"),
    );

    if (parsed.status === "ok") {
      logOrigem("cache", "lista");
    }

    return parsed;
  } catch {
    return { status: "unavailable" };
  }
}

export async function getListaMercado(): Promise<ListaMercadoResult> {
  if (isE2eMockBrapi()) {
    logOrigem("cache", "lista");
    return listaMock();
  }

  if (isE2eBrapiNetworkBlocked()) {
    console.info("[brapi] mercado: lista, rede bloqueada no e2e");
    return { status: "unavailable" };
  }

  const token = process.env.BRAPI_TOKEN;

  if (!token) {
    logFalha("lista", "BRAPI_TOKEN ausente");
    return { status: "unavailable" };
  }

  if (!mercadoAoVivoLigado()) {
    return listaDoCache(token);
  }

  try {
    const response = await fetchTickers(
      urlLista(),
      token,
      revalidateCotacaoIbovSegundos(new Date()),
      false,
    );

    if (response.status === 429 || response.status === 404 || !response.ok) {
      logFalha("lista", String(response.status));
      return listaDoCache(token);
    }

    const parsed = parseLista(
      (await response.json()) as BrapiTickersResponse,
      response.headers.get("date"),
    );

    if (parsed.status !== "ok") {
      logFalha("lista", "lista inválida");
      return listaDoCache(token);
    }

    logOrigem(
      origemPeloCabecalhoDate(response.headers.get("date"), Date.now()),
      "lista",
    );
    return parsed;
  } catch (error) {
    const message = error instanceof Error ? error.message : "erro desconhecido";
    logFalha("lista", message);
    return listaDoCache(token);
  }
}

export async function getTickersListaMercadoEmCache(): Promise<string[] | null> {
  if (isE2eMockBrapi()) {
    return parseListaTickersV2(E2E_MOCK_LISTA_MERCADO).map((item) => item.ticker);
  }

  if (isE2eBrapiNetworkBlocked()) {
    return null;
  }

  const token = process.env.BRAPI_TOKEN;

  if (!token) {
    return null;
  }

  const cached = await listaDoCache(token);

  if (cached.status !== "ok") {
    return null;
  }

  return cached.itens.map((item) => item.ticker);
}

function parseBuscaSetor(
  payload: BrapiTickersResponse,
  ticker: string,
): string | null {
  const results = Array.isArray(payload.results)
    ? payload.results.flatMap((raw) => {
        if (!raw || typeof raw !== "object") {
          return [];
        }

        const item = raw as { symbol?: unknown; sector?: unknown };
        return [
          {
            symbol: typeof item.symbol === "string" ? item.symbol : undefined,
            sector: typeof item.sector === "string" ? item.sector : null,
          },
        ];
      })
    : [];

  return setorDaBuscaExata(results, ticker);
}

async function buscaDoCache(
  ticker: string,
  token: string,
): Promise<{ hit: boolean; setor: string | null }> {
  const cached = await lerCache(urlBusca(ticker), token);

  if (!cached) {
    return { hit: false, setor: null };
  }

  try {
    logOrigem("cache", `setor ${ticker}`);
    return {
      hit: true,
      setor: parseBuscaSetor(
        (await cached.json()) as BrapiTickersResponse,
        ticker,
      ),
    };
  } catch {
    return { hit: false, setor: null };
  }
}

async function buscarSetorAoVivo(
  ticker: string,
  token: string,
): Promise<string | null> {
  try {
    const response = await fetchTickers(
      urlBusca(ticker),
      token,
      SETOR_CACHE_SEGUNDOS,
      false,
    );

    if (response.status === 429 || response.status === 404 || !response.ok) {
      logFalha(`setor ${ticker}`, String(response.status));
      const cached = await buscaDoCache(ticker, token);
      return cached.hit ? cached.setor : null;
    }

    const setor = parseBuscaSetor(
      (await response.json()) as BrapiTickersResponse,
      ticker,
    );
    logOrigem(
      origemPeloCabecalhoDate(response.headers.get("date"), Date.now()),
      `setor ${ticker}`,
    );
    return setor;
  } catch (error) {
    const message = error instanceof Error ? error.message : "erro desconhecido";
    logFalha(`setor ${ticker}`, message);
    const cached = await buscaDoCache(ticker, token);
    return cached.hit ? cached.setor : null;
  }
}

function buscaMock(ticker: string) {
  return E2E_MOCK_BUSCA_SETOR[ticker]?.sector ?? null;
}

export async function getSetoresDaCarteira(
  positions: Position[],
): Promise<SetoresCarteiraResult> {
  const tickers = positions
    .filter(posicaoComCotacao)
    .map((position) => normalizeTicker(position.ticker))
    .filter((ticker) => isValidTicker(ticker));

  if (tickers.length === 0) {
    return { status: "ok", setorPorTicker: {}, notaLimite: null };
  }

  const lista = await getListaMercado();

  if (lista.status !== "ok") {
    return { status: "unavailable" };
  }

  const mapaLista = mapaSetorDaLista(lista.itens);
  const pendentes = tickersSemSetorNaLista(tickers, mapaLista);
  const mapaBusca = new Map<string, string | null>();
  const tickersComCache: string[] = [];

  if (isE2eMockBrapi()) {
    for (const ticker of pendentes) {
      mapaBusca.set(ticker, buscaMock(ticker));
    }
  } else if (!isE2eBrapiNetworkBlocked()) {
    const token = process.env.BRAPI_TOKEN;

    if (token) {
      for (const ticker of pendentes) {
        const cached = await buscaDoCache(ticker, token);

        if (cached.hit) {
          tickersComCache.push(ticker);
          mapaBusca.set(ticker, cached.setor);
        }
      }

      const plano = planejarBuscasSetor({
        tickersPendentes: pendentes,
        tickersComCache,
      });
      const podeBuscar = mercadoAoVivoLigado();

      if (podeBuscar) {
        for (const ticker of plano.buscarAgora) {
          const setor = await buscarSetorAoVivo(ticker, token);
          mapaBusca.set(ticker, setor);
        }
      }

      const setorPorTicker: Record<string, string | null> = {};

      for (const ticker of tickers) {
        setorPorTicker[ticker] = resolverSetorAtivo(
          ticker,
          mapaLista,
          mapaBusca,
        );
      }

      const adiados = podeBuscar
        ? plano.adiadosPorLimite.length
        : pendentes.filter((ticker) => !mapaBusca.has(ticker)).length;

      return {
        status: "ok",
        setorPorTicker,
        notaLimite: podeBuscar ? notaLimiteBuscasSetor(adiados) : null,
      };
    }
  }

  const setorPorTicker: Record<string, string | null> = {};

  for (const ticker of tickers) {
    setorPorTicker[ticker] = resolverSetorAtivo(ticker, mapaLista, mapaBusca);
  }

  return { status: "ok", setorPorTicker, notaLimite: null };
}
