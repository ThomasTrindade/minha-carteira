export const E2E_MOCK_TICKER = "TEST3";
export const E2E_MOCK_QUOTE = 20;
export const E2E_MOCK_DAY_CHANGE = -0.0125;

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
