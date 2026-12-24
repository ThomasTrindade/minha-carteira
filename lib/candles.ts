export type Candle = {
  time: string;
  open: number;
  high: number;
  low: number;
  close: number;
  volume: number;
};

export type ChartPeriod = "1S" | "1M" | "3M";

const DAY_PATTERN = /^\d{4}-\d{2}-\d{2}$/;

function isFiniteNumber(value: unknown): value is number {
  return typeof value === "number" && Number.isFinite(value);
}

function isCompleteCandle(candle: Candle) {
  return (
    DAY_PATTERN.test(candle.time) &&
    isFiniteNumber(candle.open) &&
    isFiniteNumber(candle.high) &&
    isFiniteNumber(candle.low) &&
    isFiniteNumber(candle.close) &&
    isFiniteNumber(candle.volume)
  );
}

export function prepareCandles(candles: Candle[]): Candle[] {
  const byDay = new Map<string, Candle>();

  for (const candle of candles) {
    if (!isCompleteCandle(candle)) {
      continue;
    }

    byDay.set(candle.time, candle);
  }

  return [...byDay.values()].sort((left, right) =>
    left.time.localeCompare(right.time),
  );
}

export function isChartReadySeries(candles: Candle[]) {
  if (candles.length === 0) {
    return false;
  }

  for (let index = 0; index < candles.length; index += 1) {
    const candle = candles[index];

    if (!isCompleteCandle(candle)) {
      return false;
    }

    if (index > 0 && candles[index - 1].time >= candle.time) {
      return false;
    }
  }

  return true;
}

function shiftDay(day: string, period: Exclude<ChartPeriod, "3M">) {
  const [year, month, date] = day.split("-").map(Number);
  const shifted = new Date(Date.UTC(year, month - 1, date));

  if (period === "1S") {
    shifted.setUTCDate(shifted.getUTCDate() - 7);
  } else {
    shifted.setUTCMonth(shifted.getUTCMonth() - 1);
  }

  return shifted.toISOString().slice(0, 10);
}

export function sliceCandlesByPeriod(candles: Candle[], period: ChartPeriod) {
  if (period === "3M" || candles.length === 0) {
    return candles;
  }

  const cutoff = shiftDay(candles[candles.length - 1].time, period);
  return candles.filter((candle) => candle.time >= cutoff);
}
