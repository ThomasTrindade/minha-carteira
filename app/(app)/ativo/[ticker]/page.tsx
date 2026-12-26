import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { CandleChart } from "@/app/(app)/ativo/[ticker]/candle-chart";
import { LoadingStatus } from "@/components/loading-status";
import { getTickerHistory } from "@/lib/history";
import { requireUser } from "@/lib/supabase/auth";
import { isValidTicker, normalizeTicker } from "@/lib/ticker";
import { Suspense } from "react";

type AtivoPageProps = {
  params: Promise<{ ticker: string }>;
};

export async function generateMetadata({
  params,
}: AtivoPageProps): Promise<Metadata> {
  const { ticker } = await params;
  const normalized = normalizeTicker(ticker);

  return {
    title: isValidTicker(normalized) ? normalized : "Ativo",
  };
}

async function AtivoContent({ params }: AtivoPageProps) {
  await requireUser();

  const { ticker: rawTicker } = await params;
  const ticker = normalizeTicker(rawTicker);

  if (!isValidTicker(ticker)) {
    notFound();
  }

  const history = await getTickerHistory(ticker);

  return (
    <div className="flex flex-col gap-6">
      <div>
        <p className="text-sm text-zinc-600 dark:text-zinc-300">
          <Link
            href="/mercado"
            className="font-medium text-emerald-700 hover:underline dark:text-emerald-400"
          >
            Mercado
          </Link>
        </p>
        <h1 className="mt-2 text-2xl font-semibold tracking-tight">{ticker}</h1>
        <p className="mt-1 text-sm text-zinc-600 dark:text-zinc-300">
          Candles diários dos últimos meses. O período só recorta a série já
          carregada.
        </p>
      </div>
      {history.status === "ok" ? (
        <section className="flex flex-col gap-3">
          <h2 className="text-lg font-semibold tracking-tight">
            Gráfico e indicadores
          </h2>
          <CandleChart candles={history.candles} ticker={ticker} />
        </section>
      ) : (
        <p className="text-sm text-zinc-600 dark:text-zinc-300">
          {history.status === "not_in_list"
            ? "Ativo não encontrado na sua carteira ou watchlist"
            : "Histórico indisponível"}
        </p>
      )}
      <p className="text-xs text-zinc-600 dark:text-zinc-300">
        Dados com atraso, apenas informativo
      </p>
    </div>
  );
}

export default function AtivoPage({ params }: AtivoPageProps) {
  return (
    <Suspense
      fallback={<LoadingStatus>Carregando histórico...</LoadingStatus>}
    >
      <AtivoContent params={params} />
    </Suspense>
  );
}
