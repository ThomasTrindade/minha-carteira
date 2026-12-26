"use client";

import {
  addOperacao,
  type OperacaoFormState,
} from "@/app/(app)/historico/actions";
import { useActionState } from "react";

const initialState: OperacaoFormState = {};

export function AddOperacaoForm({ defaultDate }: { defaultDate: string }) {
  const [state, formAction, pending] = useActionState(
    addOperacao,
    initialState,
  );

  return (
    <form
      action={formAction}
      className="grid gap-4 rounded-2xl border border-zinc-200 bg-white p-5 dark:border-zinc-800 dark:bg-zinc-950 md:grid-cols-5"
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
        <label htmlFor="tipo" className="text-sm font-medium">
          Tipo
        </label>
        <select
          id="tipo"
          name="tipo"
          required
          defaultValue={state.tipo ?? "compra"}
          className="h-11 rounded-lg border border-zinc-300 bg-white px-3 text-base outline-none ring-emerald-600 focus:ring-2 dark:border-zinc-700 dark:bg-zinc-950"
        >
          <option value="compra">Compra</option>
          <option value="venda">Venda</option>
        </select>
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
        <label htmlFor="preco" className="text-sm font-medium">
          Preço
        </label>
        <input
          id="preco"
          name="preco"
          type="text"
          inputMode="decimal"
          required
          defaultValue={state.preco}
          placeholder="32,50"
          className="h-11 rounded-lg border border-zinc-300 bg-white px-3 text-base outline-none ring-emerald-600 focus:ring-2 dark:border-zinc-700 dark:bg-zinc-950"
        />
      </div>
      <div className="flex flex-col gap-1.5">
        <label htmlFor="data" className="text-sm font-medium">
          Data
        </label>
        <input
          id="data"
          name="data"
          type="date"
          required
          defaultValue={state.data ?? defaultDate}
          className="h-11 rounded-lg border border-zinc-300 bg-white px-3 text-base outline-none ring-emerald-600 focus:ring-2 dark:border-zinc-700 dark:bg-zinc-950"
        />
      </div>
      <div className="flex flex-col justify-end md:col-span-5">
        <button
          type="submit"
          disabled={pending}
          className="h-11 rounded-lg bg-emerald-700 text-sm font-semibold text-white hover:bg-emerald-800 disabled:opacity-70 md:w-48"
        >
          {pending ? "Salvando..." : "Registrar operação"}
        </button>
      </div>
      {state.error ? (
        <p className="text-sm text-rose-700 md:col-span-5 dark:text-rose-400">
          {state.error}
        </p>
      ) : null}
    </form>
  );
}
