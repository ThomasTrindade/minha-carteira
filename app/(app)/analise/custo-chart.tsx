"use client";

import type { PontoCusto } from "@/lib/analise";
import { formatCurrency } from "@/lib/portfolio";
import { ColorType, createChart, LineSeries } from "lightweight-charts";
import { useEffect, useRef } from "react";

const CHART_HEIGHT_PX = 280;
const LAST_POINT_COUNT = 8;

const dateFormatter = new Intl.DateTimeFormat("pt-BR", {
  timeZone: "UTC",
});

function formatChartDate(value: string) {
  return dateFormatter.format(new Date(`${value}T00:00:00.000Z`));
}

function readChartTheme() {
  return {
    background: "#141c25",
    text: "#c3ced8",
    grid: "#6b7c8d",
    border: "#6b7c8d",
    line: "#2dd4bf",
  };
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

export function CustoChart({
  pontos,
  indisponivel,
}: {
  pontos: PontoCusto[];
  indisponivel: boolean;
}) {
  const containerRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const container = containerRef.current;

    if (!container || indisponivel || pontos.length === 0) {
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

    const series = chart.addSeries(LineSeries, {
      color: theme.line,
      lineWidth: 2,
      priceLineVisible: false,
      title: "Valor investido (custo)",
    });

    series.setData(
      pontos.map((ponto) => ({
        time: ponto.data,
        value: ponto.valor,
      })),
    );
    chart.timeScale().fitContent();
    prepareChartAccessibility(container);

    return () => {
      chart.remove();
    };
  }, [indisponivel, pontos]);

  if (indisponivel) {
    return (
      <p className="text-sm text-muted">
        A evolução do custo precisa do histórico de operações no banco.
      </p>
    );
  }

  if (pontos.length === 0) {
    return (
      <p className="text-sm text-muted">
        Sem operações para montar a evolução do custo.
      </p>
    );
  }

  const lastPoints = pontos.slice(-LAST_POINT_COUNT);
  const lastPoint = pontos[pontos.length - 1];
  const chartLabel = `Gráfico do valor investido. Último ponto ${formatCurrency(lastPoint.valor)} em ${formatChartDate(lastPoint.data)}.`;

  return (
    <div className="flex flex-col gap-3">
      <p className="text-sm text-muted">{chartLabel}</p>
      <div
        ref={containerRef}
        role="img"
        aria-label={chartLabel}
        className="w-full overflow-hidden rounded-[var(--radius-card)] border border-border bg-surface"
        style={{ height: CHART_HEIGHT_PX }}
      />
      <table className="sr-only">
        <caption>Últimos pontos do valor investido</caption>
        <thead>
          <tr>
            <th scope="col">Data</th>
            <th scope="col">Valor investido</th>
          </tr>
        </thead>
        <tbody>
          {lastPoints.map((ponto) => (
            <tr key={ponto.data}>
              <td>{formatChartDate(ponto.data)}</td>
              <td>{formatCurrency(ponto.valor)}</td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}
