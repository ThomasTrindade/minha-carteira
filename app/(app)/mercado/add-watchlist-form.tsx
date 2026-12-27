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
          className="field h-10 min-w-0 flex-1 uppercase disabled:opacity-70"
        />
        <button
          type="submit"
          disabled={disabled || pending}
          className="btn-primary h-10 shrink-0"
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
