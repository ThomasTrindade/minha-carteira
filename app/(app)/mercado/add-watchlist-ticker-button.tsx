"use client";

import {
  addToWatchlist,
  type WatchlistFormState,
} from "@/app/(app)/mercado/actions";
import { FormMessage } from "@/components/form-message";
import { useActionState } from "react";

const initialState: WatchlistFormState = {};

export function AddWatchlistTickerButton({
  ticker,
  disabled,
}: {
  ticker: string;
  disabled?: boolean;
}) {
  const [state, formAction, pending] = useActionState(
    addToWatchlist,
    initialState,
  );
  const errorId = `watchlist-hoje-${ticker}`;

  return (
    <form action={formAction} className="flex flex-col items-end gap-1">
      <input type="hidden" name="ticker" value={ticker} />
      <button
        type="submit"
        disabled={disabled || pending}
        aria-label={`Adicionar ${ticker} à watchlist`}
        aria-describedby={state.error ? errorId : undefined}
        className="btn-primary h-8 px-2 text-xs"
      >
        {pending ? "Incluindo..." : "Watchlist"}
      </button>
      {state.error ? (
        <FormMessage id={errorId} message={state.error} className="text-xs" />
      ) : null}
    </form>
  );
}
