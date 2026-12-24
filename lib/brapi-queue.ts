import "server-only";

const RATE_LIMIT_COOLDOWN_MS = 5 * 60 * 1000;

let queue: Promise<void> = Promise.resolve();
let rateLimitedUntil = 0;
const inflight = new Map<string, Promise<unknown>>();

export function enqueueBrapi<T>(task: () => Promise<T>): Promise<T> {
  const run = queue.then(task, task);
  queue = run.then(
    () => undefined,
    () => undefined,
  );
  return run;
}

export function dedupeBrapi<T>(key: string, task: () => Promise<T>): Promise<T> {
  const existing = inflight.get(key);

  if (existing) {
    return existing as Promise<T>;
  }

  const run = enqueueBrapi(task).finally(() => {
    inflight.delete(key);
  });

  inflight.set(key, run);
  return run;
}

export function isBrapiRateLimited() {
  return Date.now() < rateLimitedUntil;
}

export function markBrapiRateLimited() {
  rateLimitedUntil = Date.now() + RATE_LIMIT_COOLDOWN_MS;
}

export function getBrapiRateLimitCooldownMs() {
  return RATE_LIMIT_COOLDOWN_MS;
}
