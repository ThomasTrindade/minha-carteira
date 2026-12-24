import { describe, expect, it } from "vitest";
import { bollinger, ema, macd, rsi, sma } from "./indicators";

function expectAbsent(values: Array<number | null>) {
  expect(values.every((value) => value === null)).toBe(true);
  expect(values.some((value) => value === 0 || Number.isNaN(value))).toBe(false);
}

describe("sma", () => {
  it("returns only absent values for a short series", () => {
    const result = sma([10, 11, 12], 5);

    expect(result).toHaveLength(3);
    expectAbsent(result);
  });

  it("averages the last n closes with known values", () => {
    expect(sma([1, 2, 3, 4, 5], 3)).toEqual([null, null, 2, 3, 4]);
  });

  it("returns the constant on a flat series after warmup", () => {
    expect(sma([7, 7, 7, 7], 3)).toEqual([null, null, 7, 7]);
  });
});

describe("ema", () => {
  it("returns only absent values for a short series", () => {
    const result = ema([10, 11], 3);

    expect(result).toHaveLength(2);
    expectAbsent(result);
  });

  it("seeds with SMA and applies the EMA multiplier", () => {
    // k = 2/(3+1) = 0.5; semente = SMA(1,2,3) = 2
    // próximo = 4*0.5 + 2*0.5 = 3; depois 5*0.5 + 3*0.5 = 4
    expect(ema([1, 2, 3, 4, 5], 3)).toEqual([null, null, 2, 3, 4]);
  });

  it("stays on the constant for a flat series after warmup", () => {
    expect(ema([8, 8, 8, 8, 8], 3)).toEqual([null, null, 8, 8, 8]);
  });
});

describe("rsi", () => {
  it("returns only absent values for a short series", () => {
    const result = rsi([1, 2, 3, 4, 5], 14);

    expect(result).toHaveLength(5);
    expectAbsent(result);
  });

  it("returns absent when gains and losses are both zero", () => {
    const result = rsi(Array.from({ length: 20 }, () => 10), 14);

    expect(result.slice(0, 14).every((value) => value === null)).toBe(true);
    expect(result.slice(14).every((value) => value === null)).toBe(true);
    expect(result.some((value) => value === 0 || Number.isNaN(value))).toBe(
      false,
    );
  });

  it("returns 100 when average loss is zero", () => {
    const rising = Array.from({ length: 16 }, (_, index) => index + 1);
    const result = rsi(rising, 14);

    expect(result[13]).toBeNull();
    expect(result[14]).toBe(100);
    expect(result[15]).toBe(100);
  });

  it("matches Wilder RSI on a known mixed series", () => {
    const closes = [10, 11, 12, 11, 12, 13, 12, 13, 14, 13, 14, 15, 14, 15, 16];
    const result = rsi(closes, 14);

    // 14 variações: ganhos somam 10, perdas somam 4 → RS = 2.5 → RSI = 100 - 100/3.5
    expect(result[13]).toBeNull();
    expect(result[14]).toBeCloseTo(100 - 100 / 3.5, 10);
  });
});

describe("macd", () => {
  it("returns only absent values for a short series", () => {
    const result = macd(Array.from({ length: 20 }, (_, index) => index + 1));

    expect(result.macd).toHaveLength(20);
    expectAbsent(result.macd);
    expectAbsent(result.signal);
    expectAbsent(result.histogram);
  });

  it("is zero on a constant series after warmup", () => {
    const result = macd(Array.from({ length: 40 }, () => 15));

    expect(result.macd[24]).toBeNull();
    expect(result.macd[25]).toBe(0);
    expect(result.signal[32]).toBeNull();
    expect(result.signal[33]).toBe(0);
    expect(result.histogram[33]).toBe(0);
  });

  it("matches known MACD, signal and histogram values", () => {
    const closes = [1, 2, 3, 4, 5, 6, 7];
    const result = macd(closes, 2, 3, 2);

    expect(result.macd).toEqual([null, null, 0.5, 0.5, 0.5, 0.5, 0.5]);
    expect(result.signal[2]).toBeNull();
    expect(result.signal[3]).toBeCloseTo(0.5, 10);
    expect(result.histogram[3]).toBeCloseTo(0, 10);
    expect(result.histogram[6]).toBeCloseTo(0, 10);
  });
});

describe("bollinger", () => {
  it("returns only absent values for a short series", () => {
    const result = bollinger([1, 2, 3], 20, 2);

    expect(result.middle).toHaveLength(3);
    expectAbsent(result.middle);
    expectAbsent(result.upper);
    expectAbsent(result.lower);
  });

  it("collapses to the constant when the series is flat", () => {
    const result = bollinger([5, 5, 5, 5], 3, 2);

    expect(result.middle).toEqual([null, null, 5, 5]);
    expect(result.upper).toEqual([null, null, 5, 5]);
    expect(result.lower).toEqual([null, null, 5, 5]);
  });

  it("uses SMA as the middle band and population deviation", () => {
    const result = bollinger([1, 2, 3, 4, 5], 3, 2);
    const stdev = Math.sqrt(2 / 3);

    expect(result.middle).toEqual([null, null, 2, 3, 4]);
    expect(result.upper[2]).toBeCloseTo(2 + 2 * stdev, 10);
    expect(result.lower[2]).toBeCloseTo(2 - 2 * stdev, 10);
    expect(result.upper[4]).toBeCloseTo(4 + 2 * stdev, 10);
    expect(result.lower[4]).toBeCloseTo(4 - 2 * stdev, 10);
  });
});
