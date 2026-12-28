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
