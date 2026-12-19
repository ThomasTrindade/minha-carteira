import type { Metadata } from "next";
import { QuotesFallbackNotice } from "@/components/quotes-fallback-notice";
import { ResultText } from "@/components/result-text";
import { getUserPositions } from "@/lib/positions";
import {
  formatCurrency,
  getInvestedValue,
  getPortfolioSummary,
  hasQuote,
} from "@/lib/portfolio";
import { Suspense } from "react";

export const metadata: Metadata = {
  title: "Painel",
};

async function DashboardContent() {
  const { positions, quotesFallback } = await getUserPositions();
  const quotedPositions = positions.filter(hasQuote);
  const missingQuoteCount = positions.length - quotedPositions.length;
  const invested = positions.reduce(
    (total, position) => total + getInvestedValue(position),
    0,
  );
  const summary = getPortfolioSummary(quotedPositions);

  const cards = [
    {
      label: "Valor investido",
      value: formatCurrency(invested),
      detail: "Quantidade × preço médio",
    },
    {
      label: "Valor atual",
      value: formatCurrency(summary.current),
      detail:
        missingQuoteCount > 0
          ? "Quantidade × cotação de mercado, só posições com cotação"
          : "Quantidade × cotação de mercado",
    },
  ];

  return (
    <div className="flex flex-col gap-6">
      <div>
        <h1 className="text-2xl font-semibold tracking-tight">Painel</h1>
        <p className="mt-1 text-sm text-zinc-600 dark:text-zinc-400">
          {positions.length}{" "}
          {positions.length === 1 ? "posição" : "posições"} na carteira.
          {missingQuoteCount > 0 ? ` ${missingQuoteCount} sem cotação.` : ""}
        </p>
      </div>
      <QuotesFallbackNotice show={quotesFallback} />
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
            {missingQuoteCount > 0
              ? "Rentabilidade das posições com cotação · valor atual − valor investido"
              : "Rentabilidade total · valor atual − valor investido"}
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
