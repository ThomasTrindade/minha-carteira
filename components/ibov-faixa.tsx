import { Skeleton } from "@/components/skeleton";
import { getIbovQuote } from "@/lib/ibov";
import {
  formatPontosIbov,
  textoAtualizadoIbov,
  textoVariacaoDia,
} from "@/lib/ibov-regras";
import { requireUser } from "@/lib/supabase/auth";

function tomVariacao(dayChange: number) {
  return dayChange > 0 ? "text-up" : dayChange < 0 ? "text-down" : "text-muted";
}

export function IbovFaixaSkeleton() {
  return (
    <div
      className="rounded-[var(--radius-card)] border border-border bg-surface px-4 py-3"
      aria-hidden="true"
    >
      <Skeleton className="h-4 w-24" />
      <Skeleton className="mt-2 h-7 w-48" />
      <Skeleton className="mt-2 h-4 w-64 max-w-full" />
    </div>
  );
}

export async function IbovFaixa() {
  await requireUser();
  const quote = await getIbovQuote();

  if (quote.status !== "ok") {
    return (
      <section
        aria-label="Ibovespa"
        className="rounded-[var(--radius-card)] border border-border bg-surface px-4 py-3"
      >
        <p className="text-sm font-medium text-muted">Ibovespa</p>
        <p className="mt-1 text-sm text-muted">Mercado indisponível</p>
      </section>
    );
  }

  return (
    <section
      aria-label="Ibovespa"
      className="rounded-[var(--radius-card)] border border-border bg-surface px-4 py-3"
    >
      <p className="text-sm font-medium text-muted">Ibovespa</p>
      <div className="mt-1 flex flex-wrap items-baseline gap-x-3 gap-y-1">
        <p className="text-xl font-semibold tracking-tight tabular-nums">
          {formatPontosIbov(quote.points)}
        </p>
        {quote.dayChange === null ? (
          <p className="text-sm text-muted">Sem variação</p>
        ) : (
          <p className={`text-sm font-medium ${tomVariacao(quote.dayChange)}`}>
            {textoVariacaoDia(quote.dayChange)}
          </p>
        )}
      </div>
      <p className="mt-1 text-xs text-muted">{textoAtualizadoIbov(quote.updatedAt)}</p>
    </section>
  );
}
