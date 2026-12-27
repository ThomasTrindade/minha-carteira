"use client";

import { CHART_THEME } from "@/app/(app)/analise/chart-theme";
import {
  resumoProventosMes,
  type SerieProventosMes,
} from "@/lib/graficos";
import { formatCurrency } from "@/lib/portfolio";
import {
  Bar,
  BarChart,
  CartesianGrid,
  LabelList,
  ResponsiveContainer,
  XAxis,
  YAxis,
} from "recharts";
import { useReducedMotion } from "@/app/(app)/analise/use-reduced-motion";

const CHART_HEIGHT_PX = 280;

export function ProventosMesChart({
  serie,
  semLancamentos,
  indisponivel,
}: {
  serie: SerieProventosMes;
  semLancamentos: boolean;
  indisponivel: boolean;
}) {
  const reducedMotion = useReducedMotion();

  if (indisponivel) {
    return (
      <p className="text-sm text-muted">
        Os proventos por mês precisam da tabela no banco.
      </p>
    );
  }

  if (semLancamentos) {
    return <p className="text-sm text-muted">Sem proventos lançados</p>;
  }

  const summary = resumoProventosMes(serie);

  return (
    <div className="flex flex-col gap-3">
      <p className="text-sm text-muted">{summary}</p>
      <p className="text-2xl font-semibold tracking-tight tabular-nums">
        {formatCurrency(serie.totalAno)}
        <span className="ml-2 text-sm font-medium text-muted">
          no ano {serie.ano}
        </span>
      </p>
      <div
        role="img"
        aria-label={summary}
        className="w-full overflow-hidden rounded-[var(--radius-card)] border border-border bg-surface"
        style={{ height: CHART_HEIGHT_PX }}
      >
        <ResponsiveContainer width="100%" height="100%">
          <BarChart
            data={serie.pontos}
            margin={{ top: 16, right: 8, left: 8, bottom: 8 }}
          >
            <CartesianGrid stroke={CHART_THEME.grid} vertical={false} />
            <XAxis
              dataKey="rotulo"
              tick={{ fill: CHART_THEME.text, fontSize: 12 }}
              axisLine={{ stroke: CHART_THEME.border }}
              tickLine={{ stroke: CHART_THEME.border }}
            />
            <YAxis
              tick={{ fill: CHART_THEME.text, fontSize: 12 }}
              axisLine={{ stroke: CHART_THEME.border }}
              tickLine={{ stroke: CHART_THEME.border }}
            />
            <Bar
              dataKey="valor"
              fill={CHART_THEME.accent}
              isAnimationActive={reducedMotion ? false : "auto"}
              maxBarSize={36}
            >
              <LabelList
                dataKey="valor"
                position="top"
                fill={CHART_THEME.text}
                fontSize={11}
                formatter={(value) =>
                  typeof value === "number" && value > 0
                    ? formatCurrency(value)
                    : ""
                }
              />
            </Bar>
          </BarChart>
        </ResponsiveContainer>
      </div>
      <table className="sr-only">
        <caption>Proventos por mês em {serie.ano}</caption>
        <thead>
          <tr>
            <th scope="col">Mês</th>
            <th scope="col">Valor</th>
          </tr>
        </thead>
        <tbody>
          {serie.pontos.map((ponto) => (
            <tr key={ponto.mes}>
              <td>{ponto.rotulo}</td>
              <td>{formatCurrency(ponto.valor)}</td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}
