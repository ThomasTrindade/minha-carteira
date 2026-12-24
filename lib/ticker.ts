export const TICKER_PATTERN = /^[A-Z]{4}\d{1,2}$/;

export function normalizeTicker(raw: string) {
  return raw.trim().toUpperCase();
}

export function isValidTicker(raw: string) {
  return TICKER_PATTERN.test(normalizeTicker(raw));
}
