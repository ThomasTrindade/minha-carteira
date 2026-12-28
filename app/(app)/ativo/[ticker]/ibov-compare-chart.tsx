"use client";

import { CHART_THEME } from "@/app/(app)/analise/chart-theme";
import { useReducedMotion } from "@/app/(app)/analise/use-reduced-motion";
import {
  formatPontosPercentuais,
  formatPregao,
  resumoComparacaoIbov,
  type ComparacaoIbov,
} from "@/lib/ibov-regras";
import {
  CartesianGrid,
  Legend,
  Line,
  LineChart,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from "recharts";

const CHART_HEIGHT_PX = 280;

export function IbovCompareChart({
  ticker,
  comparacao,
}: {
  ticker: string;
  comparacao: ComparacaoIbov;
}) {
  const reducedMotion = useReducedMotion();
  const summary = resumoComparacaoIbov(ticker, comparacao);
  const primeiro = comparacao.pontos[0];
  const ultimo = comparacao.pontos[comparacao.pontos.length - 1];
  const data = comparacao.pontos.map((ponto) => ({
    date: ponto.date,
    rotulo: formatPregao(ponto.date),
    ativo: ponto.ativoBase100,
    ibov: ponto.ibovBase100,
  }));

  return (
    <div className="flex flex-col gap-3">
      <p className="text-sm text-muted">{summary}</p>
      <p className="text-sm font-medium">
        Diferença final: {formatPontosPercentuais(comparacao.diferencaFinalPp)}
      </p>
      <div
        role="img"
        aria-label={summary}
        className="w-full overflow-hidden rounded-[var(--radius-card)] border border-border bg-surface"
        style={{ height: CHART_HEIGHT_PX }}
      >
        <ResponsiveContainer width="100%" height="100%">
          <LineChart data={data} margin={{ top: 8, right: 16, left: 8, bottom: 8 }}>
            <CartesianGrid stroke={CHART_THEME.grid} />
            <XAxis
              dataKey="rotulo"
              interval="preserveStartEnd"
              minTickGap={24}
              tick={{ fill: CHART_THEME.text, fontSize: 12 }}
              axisLine={{ stroke: CHART_THEME.border }}
              tickLine={{ stroke: CHART_THEME.border }}
            />
            <YAxis
              tick={{ fill: CHART_THEME.text, fontSize: 12 }}
              axisLine={{ stroke: CHART_THEME.border }}
              tickLine={{ stroke: CHART_THEME.border }}
              domain={["auto", "auto"]}
            />
            <Tooltip
              contentStyle={{
                background: CHART_THEME.surface,
                border: `1px solid ${CHART_THEME.border}`,
                color: CHART_THEME.text,
              }}
            />
            <Legend />
            <Line
              type="monotone"
              dataKey="ativo"
              name={ticker}
              stroke={CHART_THEME.accent}
              dot={false}
              isAnimationActive={reducedMotion ? false : "auto"}
            />
            <Line
              type="monotone"
              dataKey="ibov"
              name="Ibovespa"
              stroke={CHART_THEME.warning}
              dot={false}
              isAnimationActive={reducedMotion ? false : "auto"}
            />
          </LineChart>
        </ResponsiveContainer>
      </div>
      {primeiro && ultimo ? (
        <table className="w-full border-collapse text-left text-sm">
          <caption className="mb-2 text-left text-sm text-muted">
            Primeiro e último pregão em comum, base 100
          </caption>
          <thead className="border-b border-border text-xs uppercase tracking-wide text-muted">
            <tr>
              <th scope="col" className="px-3 py-2 font-medium">
                Pregão
              </th>
              <th scope="col" className="px-3 py-2 text-right font-medium">
                {ticker}
              </th>
              <th scope="col" className="px-3 py-2 text-right font-medium">
                Ibovespa
              </th>
            </tr>
          </thead>
          <tbody>
            <tr className="table-row">
              <td className="px-3 py-2">{formatPregao(primeiro.date)}</td>
              <td className="px-3 py-2 text-right tabular-nums">
                {primeiro.ativoBase100.toLocaleString("pt-BR", {
                  minimumFractionDigits: 2,
                  maximumFractionDigits: 2,
                })}
              </td>
              <td className="px-3 py-2 text-right tabular-nums">
                {primeiro.ibovBase100.toLocaleString("pt-BR", {
                  minimumFractionDigits: 2,
                  maximumFractionDigits: 2,
                })}
              </td>
            </tr>
            <tr className="table-row last:border-b-0">
              <td className="px-3 py-2">{formatPregao(ultimo.date)}</td>
              <td className="px-3 py-2 text-right tabular-nums">
                {ultimo.ativoBase100.toLocaleString("pt-BR", {
                  minimumFractionDigits: 2,
                  maximumFractionDigits: 2,
                })}
              </td>
              <td className="px-3 py-2 text-right tabular-nums">
                {ultimo.ibovBase100.toLocaleString("pt-BR", {
                  minimumFractionDigits: 2,
                  maximumFractionDigits: 2,
                })}
              </td>
            </tr>
          </tbody>
        </table>
      ) : null}
    </div>
  );
}
