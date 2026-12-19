import type { Metadata } from "next";
import { ResultText } from "@/components/result-text";
import {
  formatCurrency,
  formatQuantity,
  getPositionMetrics,
  getPositions,
} from "@/lib/portfolio";
import { requireUser } from "@/lib/supabase/auth";
import { Suspense } from "react";

export const metadata: Metadata = {
  title: "Carteira",
};

async function CarteiraContent() {
  await requireUser();
  const positions = getPositions();

  return (
    <div className="flex flex-col gap-6">
      <div>
        <h1 className="text-2xl font-semibold tracking-tight">Carteira</h1>
        <p className="mt-1 text-sm text-zinc-600 dark:text-zinc-400">
          Cada linha usa a quantidade, o preço médio e a cotação fictícios.
        </p>
      </div>
      <div className="overflow-x-auto rounded-2xl border border-zinc-200 bg-white dark:border-zinc-800 dark:bg-zinc-950">
        <table className="w-full min-w-[48rem] border-collapse text-left text-sm">
          <thead className="border-b border-zinc-200 text-xs uppercase tracking-wide text-zinc-500 dark:border-zinc-800 dark:text-zinc-400">
            <tr>
              <th className="px-4 py-3 font-medium">Ticker</th>
              <th className="px-4 py-3 text-right font-medium">Quantidade</th>
              <th className="px-4 py-3 text-right font-medium">Preço médio</th>
              <th className="px-4 py-3 text-right font-medium">Cotação</th>
              <th className="px-4 py-3 text-right font-medium">Resultado</th>
              <th className="px-4 py-3 text-right font-medium">Variação</th>
            </tr>
          </thead>
          <tbody>
            {positions.map((position) => {
              const metrics = getPositionMetrics(position);

              return (
                <tr
                  key={position.ticker}
                  className="border-b border-zinc-100 last:border-b-0 dark:border-zinc-900"
                >
                  <td className="px-4 py-3 font-semibold">{position.ticker}</td>
                  <td className="px-4 py-3 text-right tabular-nums">
                    {formatQuantity(position.quantity)}
                  </td>
                  <td className="px-4 py-3 text-right tabular-nums">
                    {formatCurrency(position.averagePrice)}
                  </td>
                  <td className="px-4 py-3 text-right tabular-nums">
                    {formatCurrency(position.quote)}
                  </td>
                  <td className="px-4 py-3 text-right font-medium">
                    <ResultText value={metrics.result} />
                  </td>
                  <td className="px-4 py-3 text-right font-medium">
                    <ResultText value={metrics.variation} format="percent" />
                  </td>
                </tr>
              );
            })}
          </tbody>
        </table>
      </div>
    </div>
  );
}

export default function CarteiraPage() {
  return (
    <Suspense
      fallback={
        <p className="text-sm text-zinc-600 dark:text-zinc-400">
          Carregando carteira...
        </p>
      }
    >
      <CarteiraContent />
    </Suspense>
  );
}
