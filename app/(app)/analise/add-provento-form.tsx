"use client";

import {
  addProvento,
  type ProventoFormState,
} from "@/app/(app)/analise/actions";
import { useActionState } from "react";

const initialState: ProventoFormState = {};

export function AddProventoForm({ defaultDate }: { defaultDate: string }) {
  const [state, formAction, pending] = useActionState(
    addProvento,
    initialState,
  );

  return (
    <form
      action={formAction}
      className="grid gap-4 rounded-2xl border border-zinc-200 bg-white p-5 dark:border-zinc-800 dark:bg-zinc-950 md:grid-cols-4"
    >
      <div className="flex flex-col gap-1.5">
        <label htmlFor="provento-ticker" className="text-sm font-medium">
          Ticker
        </label>
        <input
          id="provento-ticker"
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
        <label htmlFor="provento-tipo" className="text-sm font-medium">
          Tipo
        </label>
        <select
          id="provento-tipo"
          name="tipo"
          required
          defaultValue={state.tipo ?? "dividendo"}
          className="h-11 rounded-lg border border-zinc-300 bg-white px-3 text-base outline-none ring-emerald-600 focus:ring-2 dark:border-zinc-700 dark:bg-zinc-950"
        >
          <option value="dividendo">Dividendo</option>
          <option value="jcp">JCP</option>
          <option value="rendimento">Rendimento</option>
        </select>
      </div>
      <div className="flex flex-col gap-1.5">
        <label htmlFor="provento-valor" className="text-sm font-medium">
          Valor
        </label>
        <input
          id="provento-valor"
          name="valor"
          type="text"
          inputMode="decimal"
          required
          defaultValue={state.valor}
          placeholder="32,50"
          className="h-11 rounded-lg border border-zinc-300 bg-white px-3 text-base outline-none ring-emerald-600 focus:ring-2 dark:border-zinc-700 dark:bg-zinc-950"
        />
      </div>
      <div className="flex flex-col gap-1.5">
        <label htmlFor="provento-data" className="text-sm font-medium">
          Data
        </label>
        <input
          id="provento-data"
          name="data"
          type="date"
          required
          defaultValue={state.data ?? defaultDate}
          className="h-11 rounded-lg border border-zinc-300 bg-white px-3 text-base outline-none ring-emerald-600 focus:ring-2 dark:border-zinc-700 dark:bg-zinc-950"
        />
      </div>
      <div className="flex flex-col justify-end md:col-span-4">
        <button
          type="submit"
          disabled={pending}
          className="h-11 rounded-lg bg-emerald-700 text-sm font-semibold text-white hover:bg-emerald-800 disabled:opacity-70 md:w-48"
        >
          {pending ? "Salvando..." : "Registrar provento"}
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
