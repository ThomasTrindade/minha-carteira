export const E2E_MOCK_TICKER = "TEST3";
export const E2E_MOCK_QUOTE = 20;
export const E2E_MOCK_DAY_CHANGE = -0.0125;

export const E2E_MOCK_IBOV_POINTS = 128450.32;
export const E2E_MOCK_IBOV_DAY_CHANGE = 0.0125;
export const E2E_MOCK_IBOV_MARKET_TIME = "2026-12-22T20:30:00.000Z";
export const E2E_MOCK_IBOV_HISTORY = [
  { date: "2026-12-18", close: 100000 },
  { date: "2026-12-19", close: 101000 },
  { date: "2026-12-22", close: 102000 },
] as const;

export const E2E_MOCK_LISTA_REQUESTED_AT = "2026-12-22T20:30:00.000Z";
export const E2E_MOCK_LISTA_MERCADO = [
  {
    symbol: "ALTA1",
    sector: "Finance",
    quote: { lastPrice: 11.1, changePercent: 5.5, volume: 900000 },
  },
  {
    symbol: "ALTA2",
    sector: "Finance",
    quote: { lastPrice: 12.2, changePercent: 4.4, volume: 800000 },
  },
  {
    symbol: "ALTA3",
    sector: "Retail Trade",
    quote: { lastPrice: 13.3, changePercent: 3.3, volume: 700000 },
  },
  {
    symbol: "ALTA4",
    sector: "Retail Trade",
    quote: { lastPrice: 14.4, changePercent: 2.2, volume: 600000 },
  },
  {
    symbol: "EMPA1",
    sector: "Utilities",
    quote: { lastPrice: 15.5, changePercent: 2.2, volume: 500000 },
  },
  {
    symbol: "TEST3",
    sector: "Finance",
    quote: { lastPrice: 20, changePercent: -1.25, volume: 450000 },
  },
  {
    symbol: "ZERO1",
    sector: "Miscellaneous",
    quote: { lastPrice: 16.6, changePercent: 0, volume: 400000 },
  },
  {
    symbol: "BAIX1",
    sector: "Energy Minerals",
    quote: { lastPrice: 17.7, changePercent: -1.1, volume: 300000 },
  },
  {
    symbol: "BAIX2",
    sector: "Energy Minerals",
    quote: { lastPrice: 18.8, changePercent: -2.2, volume: 250000 },
  },
  {
    symbol: "BAIX3",
    sector: "Non-Energy Minerals",
    quote: { lastPrice: 19.9, changePercent: -3.3, volume: 200000 },
  },
  {
    symbol: "BAIX4",
    sector: "Non-Energy Minerals",
    quote: { lastPrice: 21.1, changePercent: -4.4, volume: 150000 },
  },
  {
    symbol: "BAIX5",
    sector: "Commercial Services",
    quote: { lastPrice: 22.2, changePercent: -5.5, volume: 100000 },
  },
] as const;

export const E2E_MOCK_BUSCA_SETOR: Record<
  string,
  { symbol: string; sector: string | null }
> = {
  TEST3: { symbol: "TEST3", sector: "Finance" },
};

export function isE2eBrapiNetworkBlocked() {
  return process.env.E2E_BLOCK_BRAPI === "1";
}

export function isE2eMockBrapi() {
  if (process.env.E2E_MOCK_BRAPI !== "1") {
    return false;
  }

  const vercelEnv = process.env.VERCEL_ENV;

  if (vercelEnv === "production" || vercelEnv === "preview") {
    return false;
  }

  if (process.env.NODE_ENV === "production") {
    return false;
  }

  return true;
}
