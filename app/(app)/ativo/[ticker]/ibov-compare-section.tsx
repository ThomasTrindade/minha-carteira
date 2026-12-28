import { IbovCompareChart } from "@/app/(app)/ativo/[ticker]/ibov-compare-chart";
import { Skeleton } from "@/components/skeleton";
import { UiCard } from "@/components/ui-card";
import type { Candle } from "@/lib/candles";
import { getIbovHistory } from "@/lib/ibov";
import { compararAtivoComIbov } from "@/lib/ibov-regras";

export function IbovCompareSkeleton() {
  return (
    <UiCard as="section" className="flex flex-col gap-3">
      <Skeleton className="h-6 w-48" />
      <Skeleton className="h-4 w-full" />
      <Skeleton className="h-64" />
    </UiCard>
  );
}

export async function IbovCompareSection({
  ticker,
  candles,
}: {
  ticker: string;
  candles: Candle[];
}) {
  const history = await getIbovHistory();
  const comparacao =
    history.status === "ok"
      ? compararAtivoComIbov(
          candles.map((candle) => ({ date: candle.time, close: candle.close })),
          history.closes,
        )
      : null;

  return (
    <UiCard as="section" className="flex flex-col gap-3">
      <h2 className="text-lg font-semibold tracking-tight">Ativo vs. Ibovespa</h2>
      {comparacao ? (
        <IbovCompareChart ticker={ticker} comparacao={comparacao} />
      ) : (
        <p className="text-sm text-muted">Comparação com o Ibovespa indisponível.</p>
      )}
    </UiCard>
  );
}
