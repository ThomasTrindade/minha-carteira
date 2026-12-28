import type { Metadata } from "next";
import Link from "next/link";
import { AddWatchlistForm } from "@/app/(app)/mercado/add-watchlist-form";
import { MarketWorkspace } from "@/app/(app)/mercado/market-workspace";
import { RemoveWatchlistButton } from "@/app/(app)/mercado/remove-watchlist-button";
import { CandleChart } from "@/app/(app)/ativo/[ticker]/candle-chart";
import { AnimatedNumber } from "@/components/animated-number";
import { GridItem, PageGrid } from "@/components/page-grid";
import { PageSkeleton } from "@/components/page-skeleton";
import { OperacoesSchemaNotice } from "@/components/operacoes-schema-notice";
import { IbovFaixa, IbovFaixaSkeleton } from "@/components/ibov-faixa";
import {
  MercadoHoje,
  MercadoHojeSkeleton,
} from "@/app/(app)/mercado/mercado-hoje";
import { QuotesFallbackNotice } from "@/components/quotes-fallback-notice";
import { ResultText } from "@/components/result-text";
import { ScrollRegion } from "@/components/scroll-region";
import { UiCard } from "@/components/ui-card";
import { avaliarAlertasComCotacoes } from "@/lib/alertas-avaliacao";
import { getMarketScreen } from "@/lib/market";
import { formatCurrency } from "@/lib/portfolio";
import { requireUser } from "@/lib/supabase/auth";
import { Suspense } from "react";

export const metadata: Metadata = {
  title: "Mercado",
};

type MercadoPageProps = {
  searchParams: Promise<{ ticker?: string | string[] }>;
};

function origemLabel(inPortfolio: boolean, inWatchlist: boolean) {
  if (inPortfolio && inWatchlist) {
    return "Carteira · Watchlist";
  }

  return inPortfolio ? "Carteira" : "Watchlist";
}

async function MercadoContent({ searchParams }: MercadoPageProps) {
  await requireUser();

  const { ticker } = await searchParams;
  const screen = await getMarketScreen(ticker);
  await avaliarAlertasComCotacoes(screen.items);
  const selected = screen.selectedItem;

  const list = (
    <div className="flex flex-col gap-4">
      <div>
        <h2 className="text-sm font-semibold uppercase tracking-wide text-muted">
          Lista
        </h2>
        <p className="reading mt-1 text-xs text-muted">
          Carteira e watchlist. Com o foco na lista, use as setas para trocar
          de ativo.
        </p>
      </div>
      {screen.watchlistUnavailable ? (
        <p role="status" className="text-sm text-warning">
          A watchlist ainda não está no banco. Rode o SQL de
          supabase/schema.sql no SQL Editor. A carteira continua visível.
        </p>
      ) : (
        <AddWatchlistForm />
      )}
      {screen.items.length === 0 ? (
        <p className="text-sm text-muted">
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
                    active ? "bg-surface-raised" : "hover:bg-surface-raised"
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
                    <p className="text-xs text-muted">
                      {origemLabel(item.inPortfolio, item.inWatchlist)}
                    </p>
                    <p className="text-sm tabular-nums">
                      {item.quote === null ? (
                        <span className="text-muted">Sem cotação</span>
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
        <h2 className="text-sm font-semibold uppercase tracking-wide text-muted">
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
        <p className="text-sm text-muted">
          {screen.history.status === "idle"
            ? "Selecione um ativo para ver o gráfico."
            : screen.history.status === "not_in_list"
              ? "Ativo não encontrado na sua carteira ou watchlist"
              : "Histórico indisponível"}
        </p>
      )}
    </div>
  );

  return (
    <div className="flex min-w-0 flex-col gap-6 overflow-x-hidden">
      <div>
        <h1 className="text-2xl font-semibold tracking-tight">Mercado</h1>
        <p className="reading mt-1 text-sm text-muted">
          Acompanhe a carteira e a watchlist. Cotações com atraso.
        </p>
      </div>
      <OperacoesSchemaNotice show={screen.operacoesUnavailable} />
      <QuotesFallbackNotice show={screen.quotesFallback} />
      <PageGrid>
        <GridItem md={6} xl={3}>
          <UiCard>
            <h2 className="text-sm font-medium text-muted">Ativo</h2>
            <p className="mt-3 text-2xl font-semibold tracking-tight">
              {selected?.ticker ?? "Nenhum ativo"}
            </p>
            {selected ? (
              <Link
                href={`/ativo/${selected.ticker}`}
                className="link-accent mt-2 inline-block text-sm"
              >
                Abrir página do ativo
              </Link>
            ) : (
              <p className="mt-2 text-xs text-muted">
                Selecione um ativo para ver o resumo.
              </p>
            )}
          </UiCard>
        </GridItem>
        <GridItem md={6} xl={3}>
          <UiCard>
            <h2 className="text-sm font-medium text-muted">Cotação</h2>
            <p className="mt-3 text-2xl font-semibold tracking-tight">
              {selected?.quote == null ? (
                <span className="text-muted">Sem cotação</span>
              ) : (
                <AnimatedNumber value={selected.quote} />
              )}
            </p>
          </UiCard>
        </GridItem>
        <GridItem md={6} xl={3}>
          <UiCard>
            <h2 className="text-sm font-medium text-muted">Variação</h2>
            <p className="mt-3 text-2xl font-semibold tracking-tight">
              {screen.dailyVariation === null ? (
                <span className="text-muted">Sem cotação</span>
              ) : (
                <ResultText value={screen.dailyVariation} format="percent" />
              )}
            </p>
          </UiCard>
        </GridItem>
        <GridItem md={6} xl={3}>
          <UiCard>
            <h2 className="text-sm font-medium text-muted">
              {selected?.inPortfolio ? "Posição" : "Watchlist"}
            </h2>
            {selected?.inPortfolio ? (
              <>
                <p className="mt-3 text-2xl font-semibold tracking-tight">
                  <AnimatedNumber
                    value={selected.quantity ?? 0}
                    format="quantity"
                  />
                </p>
                <p className="mt-2 text-xs text-muted">
                  Preço médio {formatCurrency(selected.averagePrice ?? 0)}
                </p>
              </>
            ) : (
              <p className="mt-3 text-sm text-muted">
                {selected
                  ? "Ativo só na watchlist, sem posição na carteira."
                  : "Selecione um ativo para ver o resumo."}
              </p>
            )}
          </UiCard>
        </GridItem>
      </PageGrid>
      <MarketWorkspace
        tickers={screen.items.map((item) => item.ticker)}
        selectedTicker={screen.selectedTicker}
        list={list}
        chart={chart}
      />
      <section className="flex flex-col gap-3">
        <h2 className="text-lg font-semibold tracking-tight">Ativos da lista</h2>
        <ScrollRegion label="Tabela da carteira e da watchlist">
          <table className="w-full min-w-[36rem] border-collapse text-left text-sm">
            <caption className="sr-only">
              Ativos da carteira e da watchlist com origem e cotação
            </caption>
            <thead className="border-b border-border text-xs uppercase tracking-wide text-muted">
              <tr>
                <th scope="col" className="px-4 py-3 font-medium">
                  Ticker
                </th>
                <th scope="col" className="px-4 py-3 font-medium">
                  Origem
                </th>
                <th scope="col" className="px-4 py-3 text-right font-medium">
                  Cotação
                </th>
                <th scope="col" className="px-4 py-3 text-right font-medium">
                  Ações
                </th>
              </tr>
            </thead>
            <tbody>
              {screen.items.length === 0 ? (
                <tr>
                  <td colSpan={4} className="px-4 py-8 text-center text-muted">
                    Nenhum ativo ainda. Inclua um ticker na watchlist ou
                    registre uma compra no histórico.
                  </td>
                </tr>
              ) : (
                screen.items.map((item) => (
                  <tr key={item.ticker} className="table-row last:border-b-0">
                    <td className="px-4 py-3 font-semibold">
                      <Link
                        href={`/mercado?ticker=${encodeURIComponent(item.ticker)}`}
                        className="link-accent"
                      >
                        {item.ticker}
                      </Link>
                    </td>
                    <td className="px-4 py-3">
                      {origemLabel(item.inPortfolio, item.inWatchlist)}
                    </td>
                    <td className="px-4 py-3 text-right tabular-nums">
                      {item.quote === null ? (
                        <span className="text-muted">Sem cotação</span>
                      ) : (
                        formatCurrency(item.quote)
                      )}
                    </td>
                    <td className="px-4 py-3 text-right">
                      {item.watchlistId ? (
                        <RemoveWatchlistButton
                          id={item.watchlistId}
                          ticker={item.ticker}
                        />
                      ) : (
                        <span className="text-muted">—</span>
                      )}
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </ScrollRegion>
      </section>
    </div>
  );
}

export default function MercadoPage({ searchParams }: MercadoPageProps) {
  return (
    <div className="flex min-w-0 flex-col gap-6">
      <Suspense fallback={<IbovFaixaSkeleton />}>
        <IbovFaixa />
      </Suspense>
      <Suspense fallback={<MercadoHojeSkeleton />}>
        <MercadoHoje />
      </Suspense>
      <Suspense
        fallback={
          <PageSkeleton label="Carregando mercado..." variant="mercado" />
        }
      >
        <MercadoContent searchParams={searchParams} />
      </Suspense>
    </div>
  );
}
