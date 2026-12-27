"use client";

import { CHART_THEME, tomResultado } from "@/app/(app)/analise/chart-theme";
import {
  formatParticipacao,
  legendaModoTreemap,
  percentualModoTreemap,
  resumoTreemap,
  textoModoTreemap,
  tituloModoTreemap,
  type BlocoTreemap,
  type TreemapModo,
} from "@/lib/graficos";
import { formatCurrency } from "@/lib/portfolio";
import { useMemo, useState } from "react";
import { ResponsiveContainer, Treemap, type TreemapNode } from "recharts";

type TreemapChartProps = {
  blocos: BlocoTreemap[];
  notaSemCotacao: string | null;
};

function valorModo(bloco: BlocoTreemap, modo: TreemapModo) {
  return modo === "dia" ? bloco.variacaoDia : bloco.resultado;
}

function alturaMapa(quantidade: number) {
  if (quantidade >= 12) {
    return 640;
  }

  if (quantidade >= 8) {
    return 480;
  }

  return 320;
}

function TreemapCell(
  props: TreemapNode & {
    blocos: BlocoTreemap[];
    modo: TreemapModo;
    compacto: boolean;
  },
) {
  const { x, y, width, height, name, blocos, modo, compacto } = props;
  const bloco = blocos.find((item) => item.ticker === name);

  if (!bloco || width <= 0 || height <= 0) {
    return null;
  }

  const fill = tomResultado(valorModo(bloco, modo));
  const percentual = percentualModoTreemap(bloco, modo);
  const fontTicker = compacto ? 10 : 12;
  const fontPercent = compacto ? 9 : 11;
  const tickerWidth = bloco.ticker.length * (compacto ? 6.4 : 7.4);
  const percentWidth = percentual.length * (compacto ? 5.6 : 6.4);
  const showTicker = width >= tickerWidth + 10 && height >= (compacto ? 16 : 18);
  const showPercent =
    showTicker &&
    width >= percentWidth + 10 &&
    height >= (compacto ? 28 : 34);
  const clipId = `treemap-clip-${bloco.ticker}`;

  return (
    <g>
      <defs>
        <clipPath id={clipId}>
          <rect x={x} y={y} width={width} height={height} />
        </clipPath>
      </defs>
      <rect
        x={x}
        y={y}
        width={width}
        height={height}
        fill={fill}
        fillOpacity={0.28}
        stroke={CHART_THEME.border}
        strokeWidth={1}
      />
      <g clipPath={`url(#${clipId})`}>
        {showTicker ? (
          <text
            x={x + 6}
            y={y + (compacto ? 14 : 18)}
            fill={CHART_THEME.text}
            fontSize={fontTicker}
            fontWeight={600}
          >
            {bloco.ticker}
          </text>
        ) : null}
        {showPercent ? (
          <text
            x={x + 6}
            y={y + (compacto ? 26 : 34)}
            fill={CHART_THEME.text}
            fontSize={fontPercent}
          >
            {percentual}
          </text>
        ) : null}
      </g>
    </g>
  );
}

export function TreemapChart({ blocos, notaSemCotacao }: TreemapChartProps) {
  const [modo, setModo] = useState<TreemapModo>("resultado");
  const data = useMemo(
    () =>
      blocos.map((bloco) => ({
        name: bloco.ticker,
        value: bloco.valor,
      })),
    [blocos],
  );

  if (blocos.length === 0) {
    return (
      <p className="text-sm text-muted">
        Nenhuma posição com cotação para montar o mapa.
      </p>
    );
  }

  const summary = resumoTreemap(blocos, modo);
  const titulo = tituloModoTreemap(modo);
  const legenda = legendaModoTreemap(modo);
  const compacto = blocos.length >= 8;
  const height = alturaMapa(blocos.length);

  return (
    <div className="flex flex-col gap-3">
      <div className="flex flex-wrap gap-2" role="group" aria-label="Cor do mapa">
        <button
          type="button"
          className={modo === "resultado" ? "btn-primary" : "btn-ghost"}
          aria-pressed={modo === "resultado"}
          onClick={() => setModo("resultado")}
        >
          Resultado
        </button>
        <button
          type="button"
          className={modo === "dia" ? "btn-primary" : "btn-ghost"}
          aria-pressed={modo === "dia"}
          onClick={() => setModo("dia")}
        >
          Variação do dia
        </button>
      </div>
      <h3 className="text-sm font-medium">{titulo}</h3>
      {notaSemCotacao ? (
        <p className="text-sm text-muted">{notaSemCotacao}</p>
      ) : null}
      <p className="sr-only">{summary}</p>
      <div
        role="img"
        aria-label={summary}
        className="w-full overflow-hidden rounded-[var(--radius-card)] border border-border bg-surface"
        style={{ height }}
      >
        <ResponsiveContainer width="100%" height="100%">
          <Treemap
            data={data}
            dataKey="value"
            nameKey="name"
            isAnimationActive={false}
            content={(node) => (
              <TreemapCell
                {...node}
                blocos={blocos}
                modo={modo}
                compacto={compacto}
              />
            )}
          />
        </ResponsiveContainer>
      </div>
      <ul className="flex flex-wrap gap-3 text-xs text-muted">
        <li>
          <span className="mr-1 inline-block h-2.5 w-2.5 rounded-full bg-up" />
          {legenda[0]}
        </li>
        <li>
          <span className="mr-1 inline-block h-2.5 w-2.5 rounded-full bg-down" />
          {legenda[1]}
        </li>
        <li>
          <span className="mr-1 inline-block h-2.5 w-2.5 rounded-full bg-muted" />
          {legenda[2]}
        </li>
      </ul>
      <div className="overflow-x-auto">
        <table className="w-full min-w-[28rem] border-collapse text-left text-sm">
          <caption className="mb-2 text-left text-xs text-muted">
            Mapa de calor da carteira: {titulo}
          </caption>
          <thead className="border-b border-border text-xs uppercase tracking-wide text-muted">
            <tr>
              <th scope="col" className="px-2 py-2 font-medium">
                Ativo
              </th>
              <th scope="col" className="px-2 py-2 text-right font-medium">
                Valor de mercado
              </th>
              <th scope="col" className="px-2 py-2 text-right font-medium">
                Participação
              </th>
              <th scope="col" className="px-2 py-2 text-right font-medium">
                {titulo}
              </th>
              <th scope="col" className="px-2 py-2 text-right font-medium">
                Percentual com sinal
              </th>
            </tr>
          </thead>
          <tbody>
            {blocos.map((bloco) => (
              <tr key={bloco.ticker} className="table-row last:border-b-0">
                <td className="px-2 py-2 font-semibold">{bloco.ticker}</td>
                <td className="px-2 py-2 text-right tabular-nums">
                  {formatCurrency(bloco.valor)}
                </td>
                <td className="px-2 py-2 text-right tabular-nums">
                  {formatParticipacao(bloco.percentual)}
                </td>
                <td className="px-2 py-2 text-right">
                  {textoModoTreemap(bloco, modo)}
                </td>
                <td className="px-2 py-2 text-right tabular-nums">
                  {percentualModoTreemap(bloco, modo)}
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  );
}
