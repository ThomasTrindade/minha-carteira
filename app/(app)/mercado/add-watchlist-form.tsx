"use client";

import {
  addToWatchlist,
  type WatchlistFormState,
} from "@/app/(app)/mercado/actions";
import { FormMessage } from "@/components/form-message";
import { useActionState } from "react";

const initialState: WatchlistFormState = {};
const ERROR_ID = "watchlist-error";

export function AddWatchlistForm({ disabled }: { disabled?: boolean }) {
  const [state, formAction, pending] = useActionState(
    addToWatchlist,
    initialState,
  );
  const invalid = Boolean(state.error);

  return (
    <form action={formAction} className="flex flex-col gap-2">
      <label htmlFor="watchlist-ticker" className="text-sm font-medium">
        Adicionar à watchlist
      </label>
      <div className="flex gap-2">
        <input
          id="watchlist-ticker"
          name="ticker"
          type="text"
          required
          autoComplete="off"
          disabled={disabled || pending}
          defaultValue={state.ticker}
          placeholder="PETR4"
          aria-invalid={invalid}
          aria-describedby={invalid ? ERROR_ID : undefined}
          className="h-10 min-w-0 flex-1 rounded-lg border border-zinc-300 bg-white px-3 text-base uppercase ring-emerald-600 focus:ring-2 disabled:opacity-70 dark:border-zinc-700 dark:bg-zinc-950"
        />
        <button
          type="submit"
          disabled={disabled || pending}
          className="h-10 shrink-0 rounded-lg bg-emerald-700 px-3 text-sm font-semibold text-white hover:bg-emerald-800 disabled:opacity-70"
        >
          {pending ? "Incluindo..." : "Incluir"}
        </button>
      </div>
      {state.error ? (
        <FormMessage id={ERROR_ID} message={state.error} />
      ) : null}
    </form>
  );
}
