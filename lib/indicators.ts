export type IndicatorPoint = number | null;

export type MacdResult = {
  macd: IndicatorPoint[];
  signal: IndicatorPoint[];
  histogram: IndicatorPoint[];
};

export type BollingerResult = {
  middle: IndicatorPoint[];
  upper: IndicatorPoint[];
  lower: IndicatorPoint[];
};

function emptySeries(length: number): IndicatorPoint[] {
  return Array.from({ length }, () => null);
}

function isValidPeriod(period: number) {
  return Number.isInteger(period) && period > 0;
}

function isFiniteNumber(value: number) {
  return Number.isFinite(value);
}

function windowIsFinite(values: number[], start: number, period: number) {
  for (let index = start; index < start + period; index += 1) {
    if (!isFiniteNumber(values[index])) {
      return false;
    }
  }

  return true;
}

function smaAt(values: number[], endIndex: number, period: number) {
  let sum = 0;

  for (let index = endIndex - period + 1; index <= endIndex; index += 1) {
    sum += values[index];
  }

  return sum / period;
}

// SMA(n): média aritmética dos últimos n fechamentos.
export function sma(values: number[], period: number): IndicatorPoint[] {
  const result = emptySeries(values.length);

  if (!isValidPeriod(period) || values.length < period) {
    return result;
  }

  for (let index = period - 1; index < values.length; index += 1) {
    if (!windowIsFinite(values, index - period + 1, period)) {
      continue;
    }

    result[index] = smaAt(values, index, period);
  }

  return result;
}

// EMA(n): semente = SMA dos primeiros n pontos; depois EMA = C*k + EMA_ant*(1-k), k = 2/(n+1).
export function ema(values: number[], period: number): IndicatorPoint[] {
  const result = emptySeries(values.length);

  if (!isValidPeriod(period) || values.length < period) {
    return result;
  }

  if (!windowIsFinite(values, 0, period)) {
    return result;
  }

  const multiplier = 2 / (period + 1);
  let previous: IndicatorPoint = smaAt(values, period - 1, period);
  result[period - 1] = previous;

  for (let index = period; index < values.length; index += 1) {
    const close = values[index];

    if (!isFiniteNumber(close) || previous === null) {
      previous = null;
      continue;
    }

    previous = close * multiplier + previous * (1 - multiplier);
    result[index] = previous;
  }

  return result;
}

function rsiFromAverages(averageGain: number, averageLoss: number): IndicatorPoint {
  // Sem movimento: ganho e perda médios zerados → ponto ausente.
  if (averageGain === 0 && averageLoss === 0) {
    return null;
  }

  // Só altas: perda média zero → RSI = 100.
  if (averageLoss === 0) {
    return 100;
  }

  // RSI = 100 - 100 / (1 + RS), RS = média de ganhos / média de perdas.
  const relativeStrength = averageGain / averageLoss;
  return 100 - 100 / (1 + relativeStrength);
}

// RSI de Wilder: primeira média = SMA das n variações; depois média = (média_ant*(n-1) + valor)/n.
export function rsi(values: number[], period = 14): IndicatorPoint[] {
  const result = emptySeries(values.length);

  if (!isValidPeriod(period) || values.length <= period) {
    return result;
  }

  let gainSum = 0;
  let lossSum = 0;

  for (let index = 1; index <= period; index += 1) {
    const previous = values[index - 1];
    const current = values[index];

    if (!isFiniteNumber(previous) || !isFiniteNumber(current)) {
      return result;
    }

    const change = current - previous;
    gainSum += Math.max(change, 0);
    lossSum += Math.max(-change, 0);
  }

  let averageGain = gainSum / period;
  let averageLoss = lossSum / period;
  result[period] = rsiFromAverages(averageGain, averageLoss);

  for (let index = period + 1; index < values.length; index += 1) {
    const previous = values[index - 1];
    const current = values[index];

    if (!isFiniteNumber(previous) || !isFiniteNumber(current)) {
      continue;
    }

    const change = current - previous;
    const gain = Math.max(change, 0);
    const loss = Math.max(-change, 0);

    averageGain = (averageGain * (period - 1) + gain) / period;
    averageLoss = (averageLoss * (period - 1) + loss) / period;
    result[index] = rsiFromAverages(averageGain, averageLoss);
  }

  return result;
}

function emaFromSparse(
  values: IndicatorPoint[],
  period: number,
): IndicatorPoint[] {
  const result = emptySeries(values.length);
  const firstValid = values.findIndex((value) => value !== null);

  if (firstValid === -1) {
    return result;
  }

  const dense: number[] = [];

  for (let index = firstValid; index < values.length; index += 1) {
    const value = values[index];

    if (value === null || !isFiniteNumber(value)) {
      return result;
    }

    dense.push(value);
  }

  const denseEma = ema(dense, period);

  for (let offset = 0; offset < denseEma.length; offset += 1) {
    result[firstValid + offset] = denseEma[offset];
  }

  return result;
}

// MACD = EMA(12) - EMA(26); sinal = EMA(9) do MACD; histograma = MACD - sinal.
export function macd(
  values: number[],
  fastPeriod = 12,
  slowPeriod = 26,
  signalPeriod = 9,
): MacdResult {
  const macdLine = emptySeries(values.length);
  const signalLine = emptySeries(values.length);
  const histogram = emptySeries(values.length);

  if (
    !isValidPeriod(fastPeriod) ||
    !isValidPeriod(slowPeriod) ||
    !isValidPeriod(signalPeriod) ||
    fastPeriod >= slowPeriod
  ) {
    return { macd: macdLine, signal: signalLine, histogram };
  }

  const fastEma = ema(values, fastPeriod);
  const slowEma = ema(values, slowPeriod);

  for (let index = 0; index < values.length; index += 1) {
    const fast = fastEma[index];
    const slow = slowEma[index];

    if (fast === null || slow === null) {
      continue;
    }

    macdLine[index] = fast - slow;
  }

  const computedSignal = emaFromSparse(macdLine, signalPeriod);

  for (let index = 0; index < values.length; index += 1) {
    const macdValue = macdLine[index];
    const signalValue = computedSignal[index];
    signalLine[index] = signalValue;

    if (macdValue === null || signalValue === null) {
      continue;
    }

    histogram[index] = macdValue - signalValue;
  }

  return { macd: macdLine, signal: signalLine, histogram };
}

function populationStdev(
  values: number[],
  endIndex: number,
  period: number,
  mean: number,
) {
  let sumSquares = 0;

  for (let index = endIndex - period + 1; index <= endIndex; index += 1) {
    const delta = values[index] - mean;
    sumSquares += delta * delta;
  }

  // Desvio populacional: divide por n, não por n-1.
  return Math.sqrt(sumSquares / period);
}

// Bollinger: meio = SMA(n); superior/inferior = SMA ± k * desvio populacional.
export function bollinger(
  values: number[],
  period = 20,
  deviations = 2,
): BollingerResult {
  const middle = sma(values, period);
  const upper = emptySeries(values.length);
  const lower = emptySeries(values.length);

  if (!isValidPeriod(period) || !Number.isFinite(deviations) || deviations < 0) {
    return { middle: emptySeries(values.length), upper, lower };
  }

  for (let index = 0; index < values.length; index += 1) {
    const mean = middle[index];

    if (mean === null) {
      continue;
    }

    const stdev = populationStdev(values, index, period, mean);
    upper[index] = mean + deviations * stdev;
    lower[index] = mean - deviations * stdev;
  }

  return { middle, upper, lower };
}
