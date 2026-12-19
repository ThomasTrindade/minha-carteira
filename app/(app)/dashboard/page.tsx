import type { Metadata } from "next";
import { ResultText } from "@/components/result-text";
import { getUserPositions } from "@/lib/positions";
import { formatCurrency, getPortfolioSummary } from "@/lib/portfolio";
import { Suspense } from "react";

export const metadata: Metadata = {
  title: "Painel",
};

async function DashboardContent() {
  const positions = await getUserPositions();
  const summary = getPortfolioSummary(positions);

  const cards = [
    {
      label: "Valor investido",
      value: formatCurrency(summary.invested),
      detail: "Quantidade × preço médio",
    },
    {
      label: "Valor atual",
      value: formatCurrency(summary.current),
      detail: "Quantidade × cotação fictícia",
    },
  ];

  return (
    <div className="flex flex-col gap-6">
      <div>
        <h1 className="text-2xl font-semibold tracking-tight">Painel</h1>
        <p className="mt-1 text-sm text-zinc-600 dark:text-zinc-400">
          {positions.length}{" "}
          {positions.length === 1 ? "posição" : "posições"} na carteira.
        </p>
      </div>
      <section className="grid gap-4 md:grid-cols-3">
        {cards.map((card) => (
          <article
            key={card.label}
            className="rounded-2xl border border-zinc-200 bg-white p-5 dark:border-zinc-800 dark:bg-zinc-950"
          >
            <h2 className="text-sm font-medium text-zinc-600 dark:text-zinc-400">
              {card.label}
            </h2>
            <p className="mt-3 text-2xl font-semibold tracking-tight tabular-nums">
              {card.value}
            </p>
            <p className="mt-2 text-xs text-zinc-500 dark:text-zinc-400">
              {card.detail}
            </p>
          </article>
        ))}
        <article className="rounded-2xl border border-zinc-200 bg-white p-5 dark:border-zinc-800 dark:bg-zinc-950">
          <h2 className="text-sm font-medium text-zinc-600 dark:text-zinc-400">
            Lucro / prejuízo
          </h2>
          <p className="mt-3 text-2xl font-semibold tracking-tight">
            <ResultText value={summary.result} />
          </p>
          <p className="mt-2 text-sm font-medium">
            <ResultText value={summary.returnRate} format="percent" />
          </p>
          <p className="mt-2 text-xs text-zinc-500 dark:text-zinc-400">
            Rentabilidade total · valor atual − valor investido
          </p>
        </article>
      </section>
    </div>
  );
}

export default function DashboardPage() {
  return (
    <Suspense
      fallback={
        <p className="text-sm text-zinc-600 dark:text-zinc-400">
          Carregando painel...
        </p>
      }
    >
      <DashboardContent />
    </Suspense>
  );
}
