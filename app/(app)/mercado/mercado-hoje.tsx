import Link from "next/link";
import { AddWatchlistTickerButton } from "@/app/(app)/mercado/add-watchlist-ticker-button";
import { Skeleton } from "@/components/skeleton";
import { UiCard } from "@/components/ui-card";
import { getListaMercado } from "@/lib/mercado-lista";
import {
  rankingMercado,
  textoAtualizadoLista,
  textoPrecoLista,
  textoVariacaoLista,
  TITULO_MAIORES_ALTAS,
  TITULO_MAIORES_BAIXAS,
  TITULO_MAIS_NEGOCIADAS,
  type ItemListaMercado,
} from "@/lib/mercado-lista-regras";
import { getUserWatchlist } from "@/lib/watchlist";
import { requireUser } from "@/lib/supabase/auth";

function tomVariacao(variacao: number) {
  return variacao > 0 ? "text-up" : variacao < 0 ? "text-down" : "text-muted";
}

function ListaPapeis({
  itens,
  vazio,
  watchlistTickers,
  watchlistIndisponivel,
}: {
  itens: ItemListaMercado[];
  vazio: string;
  watchlistTickers: Set<string>;
  watchlistIndisponivel: boolean;
}) {
  if (itens.length === 0) {
    return <p className="text-sm text-muted">{vazio}</p>;
  }

  return (
    <ul className="flex flex-col gap-3">
      {itens.map((item) => {
        const naWatchlist = watchlistTickers.has(item.ticker);

        return (
          <li
            key={item.ticker}
            className="flex items-start justify-between gap-3"
          >
            <div className="min-w-0">
              <Link
                href={`/ativo/${item.ticker}`}
                className="link-accent font-semibold"
              >
                {item.ticker}
              </Link>
              <p className="text-sm tabular-nums">{textoPrecoLista(item.preco)}</p>
              {item.variacao === null ? (
                <p className="text-xs text-muted">Sem variação</p>
              ) : (
                <p
                  className={`text-xs font-medium tabular-nums ${tomVariacao(item.variacao)}`}
                >
                  {textoVariacaoLista(item.variacao)}
                </p>
              )}
            </div>
            {watchlistIndisponivel ? null : naWatchlist ? (
              <p className="text-xs text-muted">Na watchlist</p>
            ) : (
              <AddWatchlistTickerButton ticker={item.ticker} />
            )}
          </li>
        );
      })}
    </ul>
  );
}

export function MercadoHojeSkeleton() {
  return (
    <section aria-hidden="true" className="flex flex-col gap-3">
      <Skeleton className="h-6 w-40" />
      <div className="page-grid">
        <Skeleton className="h-64 span-md-6 span-xl-4" />
        <Skeleton className="h-64 span-md-6 span-xl-4" />
        <Skeleton className="h-64 span-md-6 span-xl-4" />
      </div>
    </section>
  );
}

export async function MercadoHoje() {
  await requireUser();
  const [lista, watchlist] = await Promise.all([
    getListaMercado(),
    getUserWatchlist(),
  ]);

  if (lista.status !== "ok") {
    return (
      <section aria-labelledby="mercado-hoje-titulo" className="flex flex-col gap-3">
        <h2
          id="mercado-hoje-titulo"
          className="text-lg font-semibold tracking-tight"
        >
          Mercado hoje
        </h2>
        <p className="text-sm text-muted">Mercado indisponível</p>
      </section>
    );
  }

  const ranking = rankingMercado(lista.itens);
  const watchlistTickers = new Set(watchlist.items.map((item) => item.ticker));

  return (
    <section aria-labelledby="mercado-hoje-titulo" className="flex flex-col gap-3">
      <div>
        <h2
          id="mercado-hoje-titulo"
          className="text-lg font-semibold tracking-tight"
        >
          Mercado hoje
        </h2>
        <p className="mt-1 text-xs text-muted">
          {textoAtualizadoLista(lista.updatedAt)}
        </p>
      </div>
      <div className="page-grid">
        <UiCard as="article" className="span-md-6 span-xl-4">
          <h3 className="text-sm font-medium text-muted">{TITULO_MAIORES_ALTAS}</h3>
          <div className="mt-4">
            <ListaPapeis
              itens={ranking.altas}
              vazio="Nenhuma alta neste recorte."
              watchlistTickers={watchlistTickers}
              watchlistIndisponivel={watchlist.unavailable}
            />
          </div>
        </UiCard>
        <UiCard as="article" className="span-md-6 span-xl-4">
          <h3 className="text-sm font-medium text-muted">
            {TITULO_MAIORES_BAIXAS}
          </h3>
          <div className="mt-4">
            <ListaPapeis
              itens={ranking.baixas}
              vazio="Nenhuma baixa neste recorte."
              watchlistTickers={watchlistTickers}
              watchlistIndisponivel={watchlist.unavailable}
            />
          </div>
        </UiCard>
        <UiCard as="article" className="span-md-6 span-xl-4">
          <h3 className="text-sm font-medium text-muted">
            {TITULO_MAIS_NEGOCIADAS}
          </h3>
          <div className="mt-4">
            <ListaPapeis
              itens={ranking.maisNegociadas}
              vazio="Nenhum papel negociado neste recorte."
              watchlistTickers={watchlistTickers}
              watchlistIndisponivel={watchlist.unavailable}
            />
          </div>
        </UiCard>
      </div>
    </section>
  );
}
