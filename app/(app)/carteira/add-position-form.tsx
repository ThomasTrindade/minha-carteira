"use client";

import {
  addPosition,
  type PositionFormState,
} from "@/app/(app)/carteira/actions";
import { useActionState } from "react";

const initialState: PositionFormState = {};

export function AddPositionForm() {
  const [state, formAction, pending] = useActionState(
    addPosition,
    initialState,
  );

  return (
    <form
      action={formAction}
      className="grid gap-4 rounded-2xl border border-zinc-200 bg-white p-5 dark:border-zinc-800 dark:bg-zinc-950 md:grid-cols-4"
    >
      <div className="flex flex-col gap-1.5">
        <label htmlFor="ticker" className="text-sm font-medium">
          Ticker
        </label>
        <input
          id="ticker"
          name="ticker"
          type="text"
          required
          autoComplete="off"
          defaultValue={state.ticker}
          placeholder="PETR4"
          className="h-11 rounded-lg border border-zinc-300 bg-white px-3 text-base uppercase outline-none ring-emerald-600 focus:ring-2 dark:border-zinc-700 dark:bg-zinc-950"
        />
      </div>
      <div className="flex flex-col gap-1.5">
        <label htmlFor="quantidade" className="text-sm font-medium">
          Quantidade
        </label>
        <input
          id="quantidade"
          name="quantidade"
          type="text"
          inputMode="decimal"
          required
          defaultValue={state.quantidade}
          placeholder="100"
          className="h-11 rounded-lg border border-zinc-300 bg-white px-3 text-base outline-none ring-emerald-600 focus:ring-2 dark:border-zinc-700 dark:bg-zinc-950"
        />
      </div>
      <div className="flex flex-col gap-1.5">
        <label htmlFor="preco_medio" className="text-sm font-medium">
          Preço médio
        </label>
        <input
          id="preco_medio"
          name="preco_medio"
          type="text"
          inputMode="decimal"
          required
          defaultValue={state.precoMedio}
          placeholder="32,50"
          className="h-11 rounded-lg border border-zinc-300 bg-white px-3 text-base outline-none ring-emerald-600 focus:ring-2 dark:border-zinc-700 dark:bg-zinc-950"
        />
      </div>
      <div className="flex flex-col justify-end">
        <button
          type="submit"
          disabled={pending}
          className="h-11 rounded-lg bg-emerald-700 text-sm font-semibold text-white hover:bg-emerald-800 disabled:opacity-70"
        >
          {pending ? "Adicionando..." : "Adicionar"}
        </button>
      </div>
      {state.error ? (
        <p className="text-sm text-rose-700 md:col-span-4 dark:text-rose-400">
          {state.error}
        </p>
      ) : null}
    </form>
  );
}
