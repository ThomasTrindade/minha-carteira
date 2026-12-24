"use client";

import {
  isChartReadySeries,
  sliceCandlesByPeriod,
  type Candle,
  type ChartPeriod,
} from "@/lib/candles";
import {
  CandlestickSeries,
  ColorType,
  createChart,
  HistogramSeries,
} from "lightweight-charts";
import { useEffect, useMemo, useRef, useState } from "react";

const PERIODS: ChartPeriod[] = ["1S", "1M", "3M"];
const CHART_HEIGHT_PX = 420;

function readChartTheme() {
  const dark = window.matchMedia("(prefers-color-scheme: dark)").matches;

  return {
    background: dark ? "#09090b" : "#ffffff",
    text: dark ? "#a1a1aa" : "#3f3f46",
    grid: dark ? "#27272a" : "#e4e4e7",
    border: dark ? "#3f3f46" : "#d4d4d8",
    up: "#059669",
    down: "#e11d48",
  };
}

export function CandleChart({ candles }: { candles: Candle[] }) {
  const containerRef = useRef<HTMLDivElement>(null);
  const [period, setPeriod] = useState<ChartPeriod>("3M");
  const visibleCandles = useMemo(
    () => sliceCandlesByPeriod(candles, period),
    [candles, period],
  );
  const seriesReady =
    isChartReadySeries(candles) && isChartReadySeries(visibleCandles);

  useEffect(() => {
    const container = containerRef.current;

    if (!container || !seriesReady) {
      return;
    }

    const theme = readChartTheme();
    const chart = createChart(container, {
      autoSize: true,
      layout: {
        background: { type: ColorType.Solid, color: theme.background },
        textColor: theme.text,
      },
      grid: {
        vertLines: { color: theme.grid },
        horzLines: { color: theme.grid },
      },
      rightPriceScale: {
        borderColor: theme.border,
      },
      timeScale: {
        borderColor: theme.border,
      },
    });

    const candleSeries = chart.addSeries(CandlestickSeries, {
      upColor: theme.up,
      downColor: theme.down,
      borderVisible: false,
      wickUpColor: theme.up,
      wickDownColor: theme.down,
    });

    candleSeries.setData(
      visibleCandles.map(({ time, open, high, low, close }) => ({
        time,
        open,
        high,
        low,
        close,
      })),
    );

    const volumeSeries = chart.addSeries(
      HistogramSeries,
      {
        priceFormat: { type: "volume" },
      },
      1,
    );

    volumeSeries.setData(
      visibleCandles.map((candle) => ({
        time: candle.time,
        value: candle.volume,
        color:
          candle.close >= candle.open
            ? "rgba(5, 150, 105, 0.5)"
            : "rgba(225, 29, 72, 0.5)",
      })),
    );

    chart.panes()[1]?.setHeight(110);
    chart.timeScale().fitContent();

    const media = window.matchMedia("(prefers-color-scheme: dark)");
    const syncTheme = () => {
      const nextTheme = readChartTheme();
      chart.applyOptions({
        layout: {
          background: { type: ColorType.Solid, color: nextTheme.background },
          textColor: nextTheme.text,
        },
        grid: {
          vertLines: { color: nextTheme.grid },
          horzLines: { color: nextTheme.grid },
        },
      });
    };

    media.addEventListener("change", syncTheme);

    return () => {
      media.removeEventListener("change", syncTheme);
      chart.remove();
    };
  }, [seriesReady, visibleCandles]);

  if (!isChartReadySeries(candles)) {
    return (
      <p className="text-sm text-zinc-600 dark:text-zinc-400">
        Histórico indisponível
      </p>
    );
  }

  return (
    <div className="flex flex-col gap-4">
      <div className="flex flex-wrap gap-2">
        {PERIODS.map((option) => {
          const selected = option === period;

          return (
            <button
              key={option}
              type="button"
              onClick={() => setPeriod(option)}
              className={
                selected
                  ? "rounded-full bg-emerald-700 px-3 py-1.5 text-sm font-medium text-white"
                  : "rounded-full border border-zinc-300 px-3 py-1.5 text-sm font-medium text-zinc-700 hover:bg-zinc-100 dark:border-zinc-700 dark:text-zinc-200 dark:hover:bg-zinc-800"
              }
            >
              {option}
            </button>
          );
        })}
      </div>
      {seriesReady ? (
        <div
          ref={containerRef}
          className="w-full overflow-hidden rounded-2xl border border-zinc-200 bg-white dark:border-zinc-800 dark:bg-zinc-950"
          style={{ height: CHART_HEIGHT_PX }}
        />
      ) : (
        <p className="text-sm text-zinc-600 dark:text-zinc-400">
          Histórico indisponível
        </p>
      )}
    </div>
  );
}
