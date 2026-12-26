import type { Metadata } from "next";
import {
  DeleteAlertaButton,
  PauseAlertaButton,
  ReactivateAlertaButton,
} from "@/app/(app)/alertas/alerta-actions";
import { AddAlertaForm } from "@/app/(app)/alertas/add-alerta-form";
import { AlertasSchemaNotice } from "@/components/alertas-schema-notice";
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
        <p className="mt-1 text-sm text-zinc-600 dark:text-zinc-400">
          Alertas são verificados com cotações de até 30 minutos de atraso,
          quando você abre Painel, Carteira ou Mercado.
        </p>
      </div>
      <AlertasSchemaNotice show={unavailable} />
      {unavailable ? null : (
        <AddAlertaForm tickers={tickers} />
      )}
      <div className="overflow-x-auto rounded-2xl border border-zinc-200 bg-white dark:border-zinc-800 dark:bg-zinc-950">
        <table className="w-full min-w-[40rem] border-collapse text-left text-sm">
          <thead className="border-b border-zinc-200 text-xs uppercase tracking-wide text-zinc-500 dark:border-zinc-800 dark:text-zinc-400">
            <tr>
              <th className="px-4 py-3 font-medium">Ticker</th>
              <th className="px-4 py-3 font-medium">Condição</th>
              <th className="px-4 py-3 text-right font-medium">Preço alvo</th>
              <th className="px-4 py-3 font-medium">Estado</th>
              <th className="px-4 py-3 text-right font-medium">Ações</th>
            </tr>
          </thead>
          <tbody>
            {unavailable ? (
              <tr>
                <td
                  colSpan={5}
                  className="px-4 py-8 text-center text-zinc-500 dark:text-zinc-400"
                >
                  Os alertas ficam disponíveis depois do SQL no banco.
                </td>
              </tr>
            ) : alertas.length === 0 ? (
              <tr>
                <td
                  colSpan={5}
                  className="px-4 py-8 text-center text-zinc-500 dark:text-zinc-400"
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

                return (
                  <tr
                    key={alerta.id}
                    className="border-b border-zinc-100 last:border-b-0 dark:border-zinc-900"
                  >
                    <td className="px-4 py-3 font-semibold">
                      {alerta.ticker}
                      {soWatchlist ? (
                        <p className="mt-1 text-xs font-normal text-zinc-500 dark:text-zinc-400">
                          Avaliado em /mercado
                        </p>
                      ) : null}
                    </td>
                    <td className="px-4 py-3">
                      {labelCondicao(alerta.condicao)}
                    </td>
                    <td className="px-4 py-3 text-right tabular-nums">
                      {formatCurrency(alerta.precoAlvo)}
                    </td>
                    <td className="px-4 py-3">{estadoLabel}</td>
                    <td className="px-4 py-3">
                      <div className="flex flex-wrap items-start justify-end gap-1">
                        {estado === "vigiando" ? (
                          <PauseAlertaButton id={alerta.id} />
                        ) : (
                          <ReactivateAlertaButton id={alerta.id} />
                        )}
                        <DeleteAlertaButton id={alerta.id} />
                      </div>
                    </td>
                  </tr>
                );
              })
            )}
          </tbody>
        </table>
      </div>
    </div>
  );
}

export default function AlertasPage() {
  return (
    <Suspense
      fallback={
        <p className="text-sm text-zinc-600 dark:text-zinc-400">
          Carregando alertas...
        </p>
      }
    >
      <AlertasContent />
    </Suspense>
  );
}
