"use client";

import {
  addAlerta,
  type AlertaFormState,
} from "@/app/(app)/alertas/actions";
import { useActionState } from "react";

const initialState: AlertaFormState = {};

export function AddAlertaForm({
  tickers,
  disabled,
}: {
  tickers: string[];
  disabled?: boolean;
}) {
  const [state, formAction, pending] = useActionState(addAlerta, initialState);
  const blocked = disabled || pending || tickers.length === 0;

  return (
    <form
      action={formAction}
      className="grid gap-4 rounded-2xl border border-zinc-200 bg-white p-5 dark:border-zinc-800 dark:bg-zinc-950 md:grid-cols-4"
    >
      <div className="flex flex-col gap-1.5">
        <label htmlFor="alerta-ticker" className="text-sm font-medium">
          Ticker
        </label>
        <select
          id="alerta-ticker"
          name="ticker"
          required
          disabled={blocked}
          defaultValue={state.ticker ?? ""}
          className="h-11 rounded-lg border border-zinc-300 bg-white px-3 text-base outline-none ring-emerald-600 focus:ring-2 disabled:opacity-70 dark:border-zinc-700 dark:bg-zinc-950"
        >
          <option value="">Selecione</option>
          {tickers.map((ticker) => (
            <option key={ticker} value={ticker}>
              {ticker}
            </option>
          ))}
        </select>
      </div>
      <div className="flex flex-col gap-1.5">
        <label htmlFor="alerta-condicao" className="text-sm font-medium">
          Condição
        </label>
        <select
          id="alerta-condicao"
          name="condicao"
          required
          disabled={blocked}
          defaultValue={state.condicao ?? "acima"}
          className="h-11 rounded-lg border border-zinc-300 bg-white px-3 text-base outline-none ring-emerald-600 focus:ring-2 disabled:opacity-70 dark:border-zinc-700 dark:bg-zinc-950"
        >
          <option value="acima">Acima</option>
          <option value="abaixo">Abaixo</option>
        </select>
      </div>
      <div className="flex flex-col gap-1.5">
        <label htmlFor="alerta-preco" className="text-sm font-medium">
          Preço alvo
        </label>
        <input
          id="alerta-preco"
          name="preco_alvo"
          type="text"
          inputMode="decimal"
          required
          disabled={blocked}
          defaultValue={state.precoAlvo}
          placeholder="32,50"
          className="h-11 rounded-lg border border-zinc-300 bg-white px-3 text-base outline-none ring-emerald-600 focus:ring-2 disabled:opacity-70 dark:border-zinc-700 dark:bg-zinc-950"
        />
      </div>
      <div className="flex flex-col justify-end">
        <button
          type="submit"
          disabled={blocked}
          className="h-11 rounded-lg bg-emerald-700 text-sm font-semibold text-white hover:bg-emerald-800 disabled:opacity-70"
        >
          {pending ? "Salvando..." : "Criar alerta"}
        </button>
      </div>
      {tickers.length === 0 ? (
        <p className="text-sm text-zinc-600 md:col-span-4 dark:text-zinc-400">
          Inclua um ticker na carteira ou na watchlist para criar um alerta.
        </p>
      ) : null}
      {state.error ? (
        <p className="text-sm text-rose-700 md:col-span-4 dark:text-rose-400">
          {state.error}
        </p>
      ) : null}
    </form>
  );
}
