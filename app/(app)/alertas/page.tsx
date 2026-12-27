import type { Metadata } from "next";
import {
  DeleteAlertaButton,
  PauseAlertaButton,
  ReactivateAlertaButton,
} from "@/app/(app)/alertas/alerta-actions";
import { AddAlertaForm } from "@/app/(app)/alertas/add-alerta-form";
import { AlertasSchemaNotice } from "@/components/alertas-schema-notice";
import { PageSkeleton } from "@/components/page-skeleton";
import { ScrollRegion } from "@/components/scroll-region";
import {
  estadoAlerta,
  labelEstadoAlerta,
} from "@/lib/alertas";
import { getUserAlertas } from "@/lib/alertas-db";
import { mergeMarketList, uniqueMarketTickers } from "@/lib/market-list";
import { getUserPositionRecords } from "@/lib/positions";
import { formatCurrency } from "@/lib/portfolio";
import { requireUser } from "@/lib/supabase/auth";
import { getUserWatchlist } from "@/lib/watchlist";
import { Suspense } from "react";

export const metadata: Metadata = {
  title: "Alertas",
};

const dateTimeFormatter = new Intl.DateTimeFormat("pt-BR", {
  timeZone: "America/Sao_Paulo",
  dateStyle: "short",
  timeStyle: "short",
});

function formatDisparadoEm(value: string) {
  return dateTimeFormatter.format(new Date(value));
}

function labelCondicao(condicao: "acima" | "abaixo") {
  return condicao === "acima" ? "Acima de" : "Abaixo de";
}

async function AlertasContent() {
  await requireUser();

  const [{ alertas, unavailable }, positions, watchlist] = await Promise.all([
    getUserAlertas(),
    getUserPositionRecords(),
    getUserWatchlist(),
  ]);
  const tickers = uniqueMarketTickers(
    mergeMarketList(positions, watchlist.items),
  );
  const portfolioTickers = new Set(positions.map((position) => position.ticker));
  const watchlistTickers = new Set(watchlist.items.map((item) => item.ticker));

  return (
    <div className="flex flex-col gap-6">
      <div>
        <h1 className="text-2xl font-semibold tracking-tight">Alertas</h1>
        <p className="reading mt-1 text-sm text-muted">
          Alertas são verificados com cotações de até 30 minutos de atraso,
          quando você abre Painel, Carteira ou Mercado.
        </p>
      </div>
      <AlertasSchemaNotice show={unavailable} />
      {unavailable ? null : (
        <AddAlertaForm tickers={tickers} />
      )}
      <section className="flex flex-col gap-3">
        <h2 className="text-lg font-semibold tracking-tight">Seus alertas</h2>
        <ScrollRegion label="Tabela de alertas de preço">
          <table className="w-full min-w-[40rem] border-collapse text-left text-sm">
            <caption className="sr-only">
              Alertas de preço com ticker, condição, alvo, estado e ações
            </caption>
            <thead className="border-b border-border text-xs uppercase tracking-wide text-muted">
              <tr>
                <th scope="col" className="px-4 py-3 font-medium">
                  Ticker
                </th>
                <th scope="col" className="px-4 py-3 font-medium">
                  Condição
                </th>
                <th scope="col" className="px-4 py-3 text-right font-medium">
                  Preço alvo
                </th>
                <th scope="col" className="px-4 py-3 font-medium">
                  Estado
                </th>
                <th scope="col" className="px-4 py-3 text-right font-medium">
                  Ações
                </th>
              </tr>
            </thead>
            <tbody>
              {unavailable ? (
                <tr>
                  <td
                    colSpan={5}
                    className="px-4 py-8 text-center text-muted"
                  >
                    Os alertas ficam disponíveis depois do SQL no banco.
                  </td>
                </tr>
              ) : alertas.length === 0 ? (
                <tr>
                  <td
                    colSpan={5}
                    className="px-4 py-8 text-center text-muted"
                  >
                    Nenhum alerta ainda.
                  </td>
                </tr>
              ) : (
                alertas.map((alerta) => {
                  const estado = estadoAlerta(alerta.ativo, alerta.disparadoEm);
                  const estadoLabel = labelEstadoAlerta(
                    estado,
                    alerta.disparadoEm
                      ? formatDisparadoEm(alerta.disparadoEm)
                      : undefined,
                  );
                  const soWatchlist =
                    watchlistTickers.has(alerta.ticker) &&
                    !portfolioTickers.has(alerta.ticker);
                  const condicao = labelCondicao(alerta.condicao);
                  const precoAlvo = formatCurrency(alerta.precoAlvo);
                  const buttonProps = {
                    id: alerta.id,
                    ticker: alerta.ticker,
                    condicao,
                    precoAlvo,
                  };

                  return (
                    <tr
                      key={alerta.id}
                      className="table-row last:border-b-0"
                    >
                      <td className="px-4 py-3 font-semibold">
                        {alerta.ticker}
                        {soWatchlist ? (
                          <p className="mt-1 text-xs font-normal text-muted">
                            Avaliado em /mercado
                          </p>
                        ) : null}
                      </td>
                      <td className="px-4 py-3">{condicao}</td>
                      <td className="px-4 py-3 text-right tabular-nums">
                        {precoAlvo}
                      </td>
                      <td className="px-4 py-3">{estadoLabel}</td>
                      <td className="px-4 py-3">
                        <div className="flex flex-wrap items-start justify-end gap-1">
                          {estado === "vigiando" ? (
                            <PauseAlertaButton {...buttonProps} />
                          ) : (
                            <ReactivateAlertaButton {...buttonProps} />
                          )}
                          <DeleteAlertaButton {...buttonProps} />
                        </div>
                      </td>
                    </tr>
                  );
                })
              )}
            </tbody>
          </table>
        </ScrollRegion>
      </section>
    </div>
  );
}

export default function AlertasPage() {
  return (
    <Suspense
      fallback={<PageSkeleton label="Carregando alertas..." variant="table" />}
    >
      <AlertasContent />
    </Suspense>
  );
}
