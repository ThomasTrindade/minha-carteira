"use client";

import {
  isChartReadySeries,
  sliceCandlesByPeriod,
  type Candle,
  type ChartPeriod,
} from "@/lib/candles";
import {
  bollinger,
  macd,
  rsi,
  sma,
  type IndicatorPoint,
} from "@/lib/indicators";
import { formatCurrency } from "@/lib/portfolio";
import {
  CandlestickSeries,
  ColorType,
  createChart,
  HistogramSeries,
  LineSeries,
  LineStyle,
} from "lightweight-charts";
import { useEffect, useMemo, useRef, useState } from "react";

const PERIODS: ChartPeriod[] = ["1S", "1M", "3M"];
const BASE_CHART_HEIGHT_PX = 420;
const OSCILLATOR_PANE_HEIGHT_PX = 140;
const MAIN_PANE_STRETCH = 3.4;
const VOLUME_PANE_STRETCH = 1.15;
const OSCILLATOR_PANE_STRETCH = 1.35;

type IndicatorToggles = {
  sma9: boolean;
  sma21: boolean;
  bollinger: boolean;
  rsi: boolean;
  macd: boolean;
};

const DEFAULT_TOGGLES: IndicatorToggles = {
  sma9: true,
  sma21: true,
  bollinger: false,
  rsi: false,
  macd: false,
};

const INDICATOR_BUTTONS: Array<{
  key: keyof IndicatorToggles;
  label: string;
}> = [
  { key: "sma9", label: "SMA 9" },
  { key: "sma21", label: "SMA 21" },
  { key: "bollinger", label: "Bollinger" },
  { key: "rsi", label: "RSI" },
  { key: "macd", label: "MACD" },
];

function readChartTheme() {
  const dark = window.matchMedia("(prefers-color-scheme: dark)").matches;

  return {
    background: dark ? "#09090b" : "#ffffff",
    text: dark ? "#d4d4d8" : "#3f3f46",
    grid: dark ? "#27272a" : "#e4e4e7",
    border: dark ? "#3f3f46" : "#d4d4d8",
    up: "#059669",
    down: "#e11d48",
    sma9: dark ? "#38bdf8" : "#0284c7",
    sma21: dark ? "#fbbf24" : "#d97706",
    bollinger: dark ? "#a78bfa" : "#7c3aed",
    rsi: dark ? "#22d3ee" : "#0e7490",
    macd: dark ? "#60a5fa" : "#2563eb",
    signal: dark ? "#fb7185" : "#e11d48",
  };
}

function sliceVisible<T>(series: T[], visibleCount: number) {
  return series.slice(series.length - visibleCount);
}

function toLineData(candles: Candle[], values: IndicatorPoint[]) {
  return candles.map((candle, index) => {
    const value = values[index];

    if (value === null) {
      return { time: candle.time };
    }

    return { time: candle.time, value };
  });
}

function toHistogramData(
  candles: Candle[],
  values: IndicatorPoint[],
  upColor: string,
  downColor: string,
) {
  return candles.map((candle, index) => {
    const value = values[index];

    if (value === null) {
      return { time: candle.time };
    }

    return {
      time: candle.time,
      value,
      color: value >= 0 ? upColor : downColor,
    };
  });
}

function toggleButtonClass(selected: boolean) {
  return selected
    ? "rounded-full bg-emerald-700 px-3 py-1.5 text-sm font-medium text-white"
    : "rounded-full border border-zinc-300 px-3 py-1.5 text-sm font-medium text-zinc-700 hover:bg-zinc-100 dark:border-zinc-700 dark:text-zinc-200 dark:hover:bg-zinc-800";
}

const LAST_CANDLE_COUNT = 8;

const dateFormatter = new Intl.DateTimeFormat("pt-BR", {
  timeZone: "UTC",
});

function formatChartDate(value: string) {
  return dateFormatter.format(new Date(`${value}T00:00:00.000Z`));
}

function lastIndicatorValue(values: IndicatorPoint[]) {
  for (let index = values.length - 1; index >= 0; index -= 1) {
    const value = values[index];

    if (value !== null) {
      return value;
    }
  }

  return null;
}

function candleDirection(candle: Candle) {
  if (candle.close > candle.open) {
    return "Alta";
  }

  if (candle.close < candle.open) {
    return "Baixa";
  }

  return "Estável";
}

function prepareChartAccessibility(container: HTMLElement) {
  for (const table of container.querySelectorAll("table")) {
    table.setAttribute("role", "presentation");
  }

  for (const node of container.querySelectorAll<HTMLElement>(
    "a, button, canvas, input, select, textarea, [tabindex]",
  )) {
    node.tabIndex = -1;
  }
}

function formatIndicator(value: number | null, digits = 2) {
  if (value === null) {
    return "indisponível";
  }

  return value.toLocaleString("pt-BR", {
    minimumFractionDigits: digits,
    maximumFractionDigits: digits,
  });
}

export function CandleChart({
  candles,
  ticker,
}: {
  candles: Candle[];
  ticker?: string;
}) {
  const containerRef = useRef<HTMLDivElement>(null);
  const [period, setPeriod] = useState<ChartPeriod>("3M");
  const [toggles, setToggles] = useState<IndicatorToggles>(DEFAULT_TOGGLES);
  const visibleCandles = useMemo(
    () => sliceCandlesByPeriod(candles, period),
    [candles, period],
  );
  const indicators = useMemo(() => {
    const closes = candles.map((candle) => candle.close);

    return {
      sma9: sma(closes, 9),
      sma21: sma(closes, 21),
      bollinger: bollinger(closes, 20, 2),
      rsi: rsi(closes, 14),
      macd: macd(closes, 12, 26, 9),
    };
  }, [candles]);
  const seriesReady =
    isChartReadySeries(candles) && isChartReadySeries(visibleCandles);
  const chartHeight =
    BASE_CHART_HEIGHT_PX +
    (toggles.rsi ? OSCILLATOR_PANE_HEIGHT_PX : 0) +
    (toggles.macd ? OSCILLATOR_PANE_HEIGHT_PX : 0);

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

    const visibleCount = visibleCandles.length;
    const visibleSma9 = sliceVisible(indicators.sma9, visibleCount);
    const visibleSma21 = sliceVisible(indicators.sma21, visibleCount);
    const visibleBollinger = {
      middle: sliceVisible(indicators.bollinger.middle, visibleCount),
      upper: sliceVisible(indicators.bollinger.upper, visibleCount),
      lower: sliceVisible(indicators.bollinger.lower, visibleCount),
    };
    const visibleRsi = sliceVisible(indicators.rsi, visibleCount);
    const visibleMacd = {
      macd: sliceVisible(indicators.macd.macd, visibleCount),
      signal: sliceVisible(indicators.macd.signal, visibleCount),
      histogram: sliceVisible(indicators.macd.histogram, visibleCount),
    };

    if (toggles.sma9) {
      const sma9Series = chart.addSeries(LineSeries, {
        color: theme.sma9,
        lineWidth: 2,
        priceLineVisible: false,
        lastValueVisible: false,
        title: "SMA 9",
      });
      sma9Series.setData(toLineData(visibleCandles, visibleSma9));
    }

    if (toggles.sma21) {
      const sma21Series = chart.addSeries(LineSeries, {
        color: theme.sma21,
        lineWidth: 2,
        priceLineVisible: false,
        lastValueVisible: false,
        title: "SMA 21",
      });
      sma21Series.setData(toLineData(visibleCandles, visibleSma21));
    }

    if (toggles.bollinger) {
      const bands = [
        { values: visibleBollinger.upper, title: "BB superior" },
        { values: visibleBollinger.middle, title: "BB média" },
        { values: visibleBollinger.lower, title: "BB inferior" },
      ] as const;

      for (const band of bands) {
        const bandSeries = chart.addSeries(LineSeries, {
          color: theme.bollinger,
          lineWidth: 1,
          lineStyle:
            band.title === "BB média" ? LineStyle.Solid : LineStyle.Dashed,
          priceLineVisible: false,
          lastValueVisible: false,
          title: band.title,
        });
        bandSeries.setData(toLineData(visibleCandles, band.values));
      }
    }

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

    let nextPane = 2;

    if (toggles.rsi) {
      const rsiSeries = chart.addSeries(
        LineSeries,
        {
          color: theme.rsi,
          lineWidth: 2,
          priceLineVisible: false,
          title: "RSI 14",
        },
        nextPane,
      );
      rsiSeries.setData(toLineData(visibleCandles, visibleRsi));
      rsiSeries.createPriceLine({
        price: 70,
        color: theme.border,
        lineStyle: LineStyle.Dashed,
        axisLabelVisible: true,
      });
      rsiSeries.createPriceLine({
        price: 30,
        color: theme.border,
        lineStyle: LineStyle.Dashed,
        axisLabelVisible: true,
      });
      nextPane += 1;
    }

    if (toggles.macd) {
      const histogramSeries = chart.addSeries(
        HistogramSeries,
        {
          priceLineVisible: false,
          lastValueVisible: false,
          title: "Histograma",
        },
        nextPane,
      );
      histogramSeries.setData(
        toHistogramData(
          visibleCandles,
          visibleMacd.histogram,
          "rgba(5, 150, 105, 0.6)",
          "rgba(225, 29, 72, 0.6)",
        ),
      );

      const macdSeries = chart.addSeries(
        LineSeries,
        {
          color: theme.macd,
          lineWidth: 2,
          priceLineVisible: false,
          title: "MACD",
        },
        nextPane,
      );
      macdSeries.setData(toLineData(visibleCandles, visibleMacd.macd));

      const signalSeries = chart.addSeries(
        LineSeries,
        {
          color: theme.signal,
          lineWidth: 2,
          priceLineVisible: false,
          title: "Sinal",
        },
        nextPane,
      );
      signalSeries.setData(toLineData(visibleCandles, visibleMacd.signal));
    }

    const panes = chart.panes();
    panes[0]?.setStretchFactor(MAIN_PANE_STRETCH);
    panes[1]?.setStretchFactor(VOLUME_PANE_STRETCH);

    let oscillatorPane = 2;

    if (toggles.rsi) {
      panes[oscillatorPane]?.setStretchFactor(OSCILLATOR_PANE_STRETCH);
      oscillatorPane += 1;
    }

    if (toggles.macd) {
      panes[oscillatorPane]?.setStretchFactor(OSCILLATOR_PANE_STRETCH);
    }

    chart.timeScale().fitContent();
    prepareChartAccessibility(container);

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
  }, [indicators, seriesReady, toggles, visibleCandles]);

  if (!isChartReadySeries(candles)) {
    return (
      <p className="text-sm text-zinc-600 dark:text-zinc-300">
        Histórico indisponível
      </p>
    );
  }

  const lastCandle = visibleCandles[visibleCandles.length - 1];

  if (!seriesReady || !lastCandle) {
    return (
      <p className="text-sm text-zinc-600 dark:text-zinc-300">
        Histórico indisponível
      </p>
    );
  }

  const previousCandle = visibleCandles[visibleCandles.length - 2];
  const lastCandles = visibleCandles.slice(-LAST_CANDLE_COUNT);
  const visibleCount = visibleCandles.length;
  const lastSma9 = lastIndicatorValue(sliceVisible(indicators.sma9, visibleCount));
  const lastSma21 = lastIndicatorValue(
    sliceVisible(indicators.sma21, visibleCount),
  );
  const lastBollinger = {
    upper: lastIndicatorValue(
      sliceVisible(indicators.bollinger.upper, visibleCount),
    ),
    middle: lastIndicatorValue(
      sliceVisible(indicators.bollinger.middle, visibleCount),
    ),
    lower: lastIndicatorValue(
      sliceVisible(indicators.bollinger.lower, visibleCount),
    ),
  };
  const lastRsi = lastIndicatorValue(sliceVisible(indicators.rsi, visibleCount));
  const lastMacd = lastIndicatorValue(
    sliceVisible(indicators.macd.macd, visibleCount),
  );
  const lastSignal = lastIndicatorValue(
    sliceVisible(indicators.macd.signal, visibleCount),
  );
  const variation =
    previousCandle && previousCandle.close !== 0
      ? (lastCandle.close - previousCandle.close) / previousCandle.close
      : 0;
  const chartLabel = [
    ticker ? `Gráfico de candles de ${ticker}` : "Gráfico de candles",
    `período ${period}`,
    `último fechamento ${formatCurrency(lastCandle.close)} em ${formatChartDate(lastCandle.time)}`,
    `${candleDirection(lastCandle)} no último pregão`,
  ].join(". ");

  return (
    <div className="flex flex-col gap-4">
      <div>
        <h3 className="text-sm font-medium text-zinc-600 dark:text-zinc-300">
          Período
        </h3>
        <div className="mt-2 flex flex-wrap gap-2">
          {PERIODS.map((option) => {
            const selected = option === period;

            return (
              <button
                key={option}
                type="button"
                aria-pressed={selected}
                onClick={() => setPeriod(option)}
                className={toggleButtonClass(selected)}
              >
                {option}
              </button>
            );
          })}
        </div>
      </div>
      <div>
        <h3 className="text-sm font-medium text-zinc-600 dark:text-zinc-300">
          Indicadores
        </h3>
        <div className="mt-2 flex flex-wrap gap-2">
          {INDICATOR_BUTTONS.map((indicator) => {
            const selected = toggles[indicator.key];

            return (
              <button
                key={indicator.key}
                type="button"
                aria-pressed={selected}
                onClick={() =>
                  setToggles((current) => ({
                    ...current,
                    [indicator.key]: !current[indicator.key],
                  }))
                }
                className={toggleButtonClass(selected)}
              >
                {indicator.label}
              </button>
            );
          })}
        </div>
      </div>
      <p className="text-sm text-zinc-600 dark:text-zinc-300">{chartLabel}.</p>
      {toggles.sma9 ||
      toggles.sma21 ||
      toggles.bollinger ||
      toggles.rsi ||
      toggles.macd ? (
        <ul className="flex flex-col gap-1 text-sm text-zinc-600 dark:text-zinc-300">
          {toggles.sma9 ? (
            <li>
              SMA 9:{" "}
              {lastSma9 === null ? "indisponível" : formatCurrency(lastSma9)}
            </li>
          ) : null}
          {toggles.sma21 ? (
            <li>
              SMA 21:{" "}
              {lastSma21 === null ? "indisponível" : formatCurrency(lastSma21)}
            </li>
          ) : null}
          {toggles.bollinger ? (
            <li>
              Bollinger: superior{" "}
              {lastBollinger.upper === null
                ? "indisponível"
                : formatCurrency(lastBollinger.upper)}
              , média{" "}
              {lastBollinger.middle === null
                ? "indisponível"
                : formatCurrency(lastBollinger.middle)}
              , inferior{" "}
              {lastBollinger.lower === null
                ? "indisponível"
                : formatCurrency(lastBollinger.lower)}
            </li>
          ) : null}
          {toggles.rsi ? <li>RSI 14: {formatIndicator(lastRsi)}</li> : null}
          {toggles.macd ? (
            <li>
              MACD: {formatIndicator(lastMacd, 4)}, sinal{" "}
              {formatIndicator(lastSignal, 4)}
            </li>
          ) : null}
        </ul>
      ) : null}
      {seriesReady ? (
        <div
          ref={containerRef}
          role="img"
          aria-label={chartLabel}
          className="w-full overflow-hidden rounded-2xl border border-zinc-200 bg-white dark:border-zinc-800 dark:bg-zinc-950"
          style={{ height: chartHeight }}
        />
      ) : (
        <p className="text-sm text-zinc-600 dark:text-zinc-300">
          Histórico indisponível
        </p>
      )}
      <table className="sr-only">
        <caption>
          Últimos candles{ticker ? ` de ${ticker}` : ""} no período {period}.
          Variação do último pregão: {(variation * 100).toFixed(2)}%.
        </caption>
        <thead>
          <tr>
            <th scope="col">Data</th>
            <th scope="col">Abertura</th>
            <th scope="col">Máxima</th>
            <th scope="col">Mínima</th>
            <th scope="col">Fechamento</th>
            <th scope="col">Volume</th>
            <th scope="col">Movimento</th>
          </tr>
        </thead>
        <tbody>
          {lastCandles.map((candle) => (
            <tr key={candle.time}>
              <td>{formatChartDate(candle.time)}</td>
              <td>{formatCurrency(candle.open)}</td>
              <td>{formatCurrency(candle.high)}</td>
              <td>{formatCurrency(candle.low)}</td>
              <td>{formatCurrency(candle.close)}</td>
              <td>{candle.volume.toLocaleString("pt-BR")}</td>
              <td>{candleDirection(candle)}</td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}
