import type { Metadata } from "next";
import Link from "next/link";
import { AddWatchlistForm } from "@/app/(app)/mercado/add-watchlist-form";
import { MarketWorkspace } from "@/app/(app)/mercado/market-workspace";
import { RemoveWatchlistButton } from "@/app/(app)/mercado/remove-watchlist-button";
import { CandleChart } from "@/app/(app)/ativo/[ticker]/candle-chart";
import { LoadingStatus } from "@/components/loading-status";
import { OperacoesSchemaNotice } from "@/components/operacoes-schema-notice";
import { QuotesFallbackNotice } from "@/components/quotes-fallback-notice";
import { ResultText } from "@/components/result-text";
import { avaliarAlertasComCotacoes } from "@/lib/alertas-avaliacao";
import { getMarketScreen } from "@/lib/market";
import { formatCurrency, formatQuantity } from "@/lib/portfolio";
import { requireUser } from "@/lib/supabase/auth";
import { Suspense } from "react";

export const metadata: Metadata = {
  title: "Mercado",
};

type MercadoPageProps = {
  searchParams: Promise<{ ticker?: string | string[] }>;
};

async function MercadoContent({ searchParams }: MercadoPageProps) {
  await requireUser();

  const { ticker } = await searchParams;
  const screen = await getMarketScreen(ticker);
  await avaliarAlertasComCotacoes(screen.items);
  const selected = screen.selectedItem;

  const list = (
    <div className="flex flex-col gap-4">
      <div>
        <h2 className="text-sm font-semibold uppercase tracking-wide text-zinc-600 dark:text-zinc-300">
          Lista
        </h2>
        <p className="mt-1 text-xs text-zinc-600 dark:text-zinc-300">
          Carteira e watchlist. Com o foco na lista, use as setas para trocar
          de ativo.
        </p>
      </div>
      {screen.watchlistUnavailable ? (
        <p role="status" className="text-sm text-amber-800 dark:text-amber-300">
          A watchlist ainda não está no banco. Rode o SQL de
          supabase/schema.sql no SQL Editor. A carteira continua visível.
        </p>
      ) : (
        <AddWatchlistForm />
      )}
      {screen.items.length === 0 ? (
        <p className="text-sm text-zinc-600 dark:text-zinc-300">
          Nenhum ativo ainda. Inclua um ticker na watchlist ou registre uma
          compra no histórico.
        </p>
      ) : (
        <ul className="flex flex-col gap-1">
          {screen.items.map((item) => {
            const active = item.ticker === screen.selectedTicker;

            return (
              <li key={item.ticker}>
                <div
                  className={`flex items-start justify-between gap-2 rounded-xl px-2 py-2 ${
                    active
                      ? "bg-emerald-50 dark:bg-emerald-950"
                      : "hover:bg-zinc-50 dark:hover:bg-zinc-900"
                  }`}
                >
                  <Link
                    href={`/mercado?ticker=${encodeURIComponent(item.ticker)}`}
                    aria-current={active ? "true" : undefined}
                    className="min-w-0 flex-1"
                  >
                    <p className="font-semibold">
                      {item.ticker}
                      {active ? (
                        <span className="sr-only">, selecionado</span>
                      ) : null}
                    </p>
                    <p className="text-xs text-zinc-600 dark:text-zinc-300">
                      {item.inPortfolio ? "Carteira" : "Watchlist"}
                      {item.inPortfolio && item.inWatchlist
                        ? " · Watchlist"
                        : ""}
                    </p>
                    <p className="text-sm tabular-nums">
                      {item.quote === null ? (
                        <span className="text-zinc-600 dark:text-zinc-300">
                          Sem cotação
                        </span>
                      ) : (
                        formatCurrency(item.quote)
                      )}
                    </p>
                  </Link>
                  {item.watchlistId ? (
                    <RemoveWatchlistButton
                      id={item.watchlistId}
                      ticker={item.ticker}
                    />
                  ) : null}
                </div>
              </li>
            );
          })}
        </ul>
      )}
    </div>
  );

  const chart = (
    <div className="flex min-w-0 flex-col gap-4">
      <div>
        <h2 className="text-sm font-semibold uppercase tracking-wide text-zinc-600 dark:text-zinc-300">
          Gráfico
        </h2>
        <p className="mt-1 text-lg font-semibold">
          {screen.selectedTicker ?? "Nenhum ativo"}
        </p>
      </div>
      {screen.history.status === "ok" ? (
        <CandleChart
          candles={screen.history.candles}
          ticker={screen.selectedTicker ?? undefined}
        />
      ) : (
        <p className="text-sm text-zinc-600 dark:text-zinc-300">
          {screen.history.status === "idle"
            ? "Selecione um ativo para ver o gráfico."
            : screen.history.status === "not_in_list"
              ? "Ativo não encontrado na sua carteira ou watchlist"
              : "Histórico indisponível"}
        </p>
      )}
    </div>
  );

  const summary = (
    <div className="flex flex-col gap-4">
      <div>
        <h2 className="text-sm font-semibold uppercase tracking-wide text-zinc-600 dark:text-zinc-300">
          Resumo
        </h2>
        <p className="mt-1 text-lg font-semibold">
          {selected?.ticker ?? "Nenhum ativo"}
        </p>
      </div>
      {selected ? (
        <dl className="flex flex-col gap-3 text-sm">
          <div>
            <dt className="text-zinc-600 dark:text-zinc-300">Cotação</dt>
            <dd className="mt-1 text-base font-semibold tabular-nums">
              {selected.quote === null ? (
                <span className="font-medium text-zinc-600 dark:text-zinc-300">
                  Sem cotação
                </span>
              ) : (
                formatCurrency(selected.quote)
              )}
            </dd>
          </div>
          <div>
            <dt className="text-zinc-600 dark:text-zinc-300">Variação</dt>
            <dd className="mt-1 text-base font-semibold">
              {screen.dailyVariation === null ? (
                <span className="font-medium text-zinc-600 dark:text-zinc-300">
                  Sem cotação
                </span>
              ) : (
                <ResultText value={screen.dailyVariation} format="percent" />
              )}
            </dd>
          </div>
          {selected.inPortfolio ? (
            <>
              <div>
                <dt className="text-zinc-600 dark:text-zinc-300">Preço médio</dt>
                <dd className="mt-1 text-base font-semibold tabular-nums">
                  {formatCurrency(selected.averagePrice ?? 0)}
                </dd>
              </div>
              <div>
                <dt className="text-zinc-600 dark:text-zinc-300">Quantidade</dt>
                <dd className="mt-1 text-base font-semibold tabular-nums">
                  {formatQuantity(selected.quantity ?? 0)}
                </dd>
              </div>
            </>
          ) : null}
        </dl>
      ) : (
        <p className="text-sm text-zinc-600 dark:text-zinc-300">
          Selecione um ativo para ver o resumo.
        </p>
      )}
      {selected ? (
        <Link
          href={`/ativo/${selected.ticker}`}
          className="text-sm font-medium text-emerald-700 hover:underline dark:text-emerald-400"
        >
          Abrir página do ativo
        </Link>
      ) : null}
    </div>
  );

  return (
    <div className="flex min-w-0 flex-col gap-6 overflow-x-hidden">
      <div>
        <h1 className="text-2xl font-semibold tracking-tight">Mercado</h1>
        <p className="mt-1 text-sm text-zinc-600 dark:text-zinc-300">
          Acompanhe a carteira e a watchlist. Cotações com atraso.
        </p>
      </div>
      <OperacoesSchemaNotice show={screen.operacoesUnavailable} />
      <QuotesFallbackNotice show={screen.quotesFallback} />
      <MarketWorkspace
        tickers={screen.items.map((item) => item.ticker)}
        selectedTicker={screen.selectedTicker}
        list={list}
        chart={chart}
        summary={summary}
      />
    </div>
  );
}

export default function MercadoPage({ searchParams }: MercadoPageProps) {
  return (
    <Suspense fallback={<LoadingStatus>Carregando mercado...</LoadingStatus>}>
      <MercadoContent searchParams={searchParams} />
    </Suspense>
  );
}
