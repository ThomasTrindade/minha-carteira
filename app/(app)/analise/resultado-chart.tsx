"use client";

import { CHART_THEME, tomResultado } from "@/app/(app)/analise/chart-theme";
import { resumoResultado, type BarraResultado } from "@/lib/graficos";
import {
  Bar,
  BarChart,
  CartesianGrid,
  Cell,
  LabelList,
  ResponsiveContainer,
  XAxis,
  YAxis,
} from "recharts";
import { useReducedMotion } from "@/app/(app)/analise/use-reduced-motion";

const ROW_HEIGHT_PX = 44;
const MIN_HEIGHT_PX = 220;

function ResultadoBarLabel(props: {
  x?: number | string;
  y?: number | string;
  width?: number | string;
  height?: number | string;
  value?: unknown;
}) {
  const x = Number(props.x ?? 0);
  const y = Number(props.y ?? 0);
  const width = Number(props.width ?? 0);
  const height = Number(props.height ?? 0);
  const label = typeof props.value === "string" ? props.value : "";

  if (!label) {
    return null;
  }

  return (
    <text
      x={Math.max(x, x + width) + 8}
      y={y + height / 2}
      fill={CHART_THEME.text}
      fontSize={12}
      dominantBaseline="middle"
    >
      {label}
    </text>
  );
}

export function ResultadoChart({ barras }: { barras: BarraResultado[] }) {
  const reducedMotion = useReducedMotion();

  if (barras.length === 0) {
    return (
      <p className="text-sm text-muted">
        Nenhuma posição com cotação para montar o resultado por ativo.
      </p>
    );
  }

  const summary = resumoResultado(barras);
  const height = Math.max(MIN_HEIGHT_PX, barras.length * ROW_HEIGHT_PX + 48);

  return (
    <div className="flex flex-col gap-3">
      <p className="text-sm text-muted">{summary}</p>
      <div
        role="img"
        aria-label={summary}
        className="w-full overflow-hidden rounded-[var(--radius-card)] border border-border bg-surface"
        style={{ height }}
      >
        <ResponsiveContainer width="100%" height="100%">
          <BarChart
            data={barras}
            layout="vertical"
            margin={{ top: 8, right: 148, left: 8, bottom: 8 }}
          >
            <CartesianGrid stroke={CHART_THEME.grid} horizontal={false} />
            <XAxis
              type="number"
              tick={{ fill: CHART_THEME.text, fontSize: 12 }}
              axisLine={{ stroke: CHART_THEME.border }}
              tickLine={{ stroke: CHART_THEME.border }}
            />
            <YAxis
              type="category"
              dataKey="ticker"
              width={64}
              tick={{ fill: CHART_THEME.text, fontSize: 12 }}
              axisLine={{ stroke: CHART_THEME.border }}
              tickLine={{ stroke: CHART_THEME.border }}
            />
            <Bar
              dataKey="resultado"
              isAnimationActive={reducedMotion ? false : "auto"}
              maxBarSize={28}
            >
              {barras.map((barra) => (
                <Cell
                  key={barra.ticker}
                  fill={tomResultado(barra.resultado)}
                />
              ))}
              <LabelList dataKey="texto" content={ResultadoBarLabel} />
            </Bar>
          </BarChart>
        </ResponsiveContainer>
      </div>
      <table className="sr-only">
        <caption>Resultado por ativo</caption>
        <thead>
          <tr>
            <th scope="col">Ativo</th>
            <th scope="col">Resultado</th>
          </tr>
        </thead>
        <tbody>
          {barras.map((barra) => (
            <tr key={barra.ticker}>
              <td>{barra.ticker}</td>
              <td>{barra.texto}</td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}
