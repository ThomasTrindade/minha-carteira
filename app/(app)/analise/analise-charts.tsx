"use client";

import { CustoChart } from "@/app/(app)/analise/custo-chart";
import type { FatiaAlocacao, PontoCusto } from "@/lib/analise";
import { formatCurrency } from "@/lib/portfolio";
import { useMemo } from "react";

const percentFormatter = new Intl.NumberFormat("pt-BR", {
  style: "percent",
  minimumFractionDigits: 2,
  maximumFractionDigits: 2,
});

const FATIA_CORES = [
  "#047857",
  "#0284c7",
  "#d97706",
  "#7c3aed",
  "#e11d48",
  "#0f766e",
  "#4f46e5",
  "#ca8a04",
];

const DONUT_SIZE = 220;
const DONUT_RADIUS = 72;
const DONUT_STROKE = 28;

function fatiaCor(index: number) {
  return FATIA_CORES[index % FATIA_CORES.length];
}

function AlocacaoChart({ fatias }: { fatias: FatiaAlocacao[] }) {
  const circumference = 2 * Math.PI * DONUT_RADIUS;
  const slices = useMemo(() => {
    return fatias.map((fatia, index) => {
      const length = fatia.percentual * circumference;
      const offset = fatias
        .slice(0, index)
        .reduce((sum, item) => sum + item.percentual * circumference, 0);

      return {
        ...fatia,
        color: fatiaCor(index),
        dasharray: `${length} ${circumference - length}`,
        dashoffset: -offset,
      };
    });
  }, [circumference, fatias]);

  if (fatias.length === 0) {
    return (
      <p className="text-sm text-zinc-600 dark:text-zinc-300">
        Nenhuma posição com cotação para montar a alocação.
      </p>
    );
  }

  const summary = slices
    .map(
      (slice) =>
        `${slice.ticker} ${formatCurrency(slice.valor)} (${percentFormatter.format(slice.percentual)})`,
    )
    .join("; ");

  return (
    <div className="flex flex-col items-center gap-6 lg:flex-row lg:items-start">
      <svg
        viewBox={`0 0 ${DONUT_SIZE} ${DONUT_SIZE}`}
        className="h-52 w-52 shrink-0"
        role="img"
        aria-label={`Alocação por ativo: ${summary}`}
      >
        <circle
          cx={DONUT_SIZE / 2}
          cy={DONUT_SIZE / 2}
          r={DONUT_RADIUS}
          fill="none"
          className="stroke-zinc-200 dark:stroke-zinc-800"
          strokeWidth={DONUT_STROKE}
        />
        {slices.map((slice) => (
          <circle
            key={slice.ticker}
            cx={DONUT_SIZE / 2}
            cy={DONUT_SIZE / 2}
            r={DONUT_RADIUS}
            fill="none"
            stroke={slice.color}
            strokeWidth={DONUT_STROKE}
            strokeDasharray={slice.dasharray}
            strokeDashoffset={slice.dashoffset}
            transform={`rotate(-90 ${DONUT_SIZE / 2} ${DONUT_SIZE / 2})`}
          />
        ))}
      </svg>
      <ul className="flex w-full flex-col gap-2 text-sm">
        {slices.map((slice) => (
          <li
            key={slice.ticker}
            className="flex items-center justify-between gap-3"
          >
            <span className="flex items-center gap-2 font-medium">
              <span
                className="h-2.5 w-2.5 rounded-full"
                style={{ backgroundColor: slice.color }}
                aria-hidden="true"
              />
              {slice.ticker}
            </span>
            <span className="tabular-nums text-zinc-600 dark:text-zinc-300">
              {formatCurrency(slice.valor)} ·{" "}
              {percentFormatter.format(slice.percentual)}
            </span>
          </li>
        ))}
      </ul>
    </div>
  );
}

export function AnaliseCharts({
  fatias,
  pontos,
  notaSemCotacao,
  custoIndisponivel,
}: {
  fatias: FatiaAlocacao[];
  pontos: PontoCusto[];
  notaSemCotacao: string | null;
  custoIndisponivel: boolean;
}) {
  return (
    <section className="grid gap-4 xl:grid-cols-2">
      <article className="rounded-2xl border border-zinc-200 bg-white p-5 dark:border-zinc-800 dark:bg-zinc-950">
        <h2 className="text-sm font-medium text-zinc-600 dark:text-zinc-300">
          Alocação por ativo
        </h2>
        <p className="mt-1 text-xs text-zinc-600 dark:text-zinc-300">
          Valor de mercado das posições com cotação.
        </p>
        {notaSemCotacao ? (
          <p className="mt-2 text-sm text-zinc-600 dark:text-zinc-300">
            {notaSemCotacao}
          </p>
        ) : null}
        <div className="mt-4">
          <AlocacaoChart fatias={fatias} />
        </div>
      </article>
      <article className="rounded-2xl border border-zinc-200 bg-white p-5 dark:border-zinc-800 dark:bg-zinc-950">
        <h2 className="text-sm font-medium text-zinc-600 dark:text-zinc-300">
          Valor investido (custo)
        </h2>
        <p className="mt-1 text-xs text-zinc-600 dark:text-zinc-300">
          Acumulado das compras menos o custo das vendas. Não é valor de
          mercado.
        </p>
        <div className="mt-4">
          <CustoChart pontos={pontos} indisponivel={custoIndisponivel} />
        </div>
      </article>
    </section>
  );
}
