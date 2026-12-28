import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { CandleChart } from "@/app/(app)/ativo/[ticker]/candle-chart";
import {
  IbovCompareSection,
  IbovCompareSkeleton,
} from "@/app/(app)/ativo/[ticker]/ibov-compare-section";
import { PageSkeleton } from "@/components/page-skeleton";
import { UiCard } from "@/components/ui-card";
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
        <p className="text-sm text-muted">
          <Link
            href="/mercado"
            className="link-accent"
          >
            Mercado
          </Link>
        </p>
        <h1 className="mt-2 text-2xl font-semibold tracking-tight">{ticker}</h1>
        <p className="reading mt-1 text-sm text-muted">
          Candles diários dos últimos meses. O período só recorta a série já
          carregada.
        </p>
      </div>
      {history.status === "ok" ? (
        <>
          <UiCard as="section" className="flex flex-col gap-3">
            <h2 className="text-lg font-semibold tracking-tight">
              Gráfico e indicadores
            </h2>
            <CandleChart candles={history.candles} ticker={ticker} />
          </UiCard>
          <Suspense fallback={<IbovCompareSkeleton />}>
            <IbovCompareSection ticker={ticker} candles={history.candles} />
          </Suspense>
        </>
      ) : history.status === "not_in_list" ? (
        <p className="text-sm text-muted">
          Ativo não encontrado na sua carteira, na sua watchlist ou na lista de
          mercado.{" "}
          <Link href="/mercado" className="link-accent">
            Ir para o Mercado
          </Link>
        </p>
      ) : (
        <p className="text-sm text-muted">Histórico indisponível</p>
      )}
      <p className="text-xs text-muted">
        Dados com atraso, apenas informativo
      </p>
    </div>
  );
}

export default function AtivoPage({ params }: AtivoPageProps) {
  return (
    <Suspense
      fallback={<PageSkeleton label="Carregando histórico..." variant="table" />}
    >
      <AtivoContent params={params} />
    </Suspense>
  );
}
