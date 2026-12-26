"use client";

import {
  deleteProvento,
  type DeleteProventoState,
} from "@/app/(app)/analise/actions";
import { FormMessage } from "@/components/form-message";
import { useActionState } from "react";

const initialState: DeleteProventoState = {};

export function DeleteProventoButton({
  id,
  ticker,
  data,
}: {
  id: string;
  ticker: string;
  data: string;
}) {
  const [state, formAction, pending] = useActionState(
    deleteProvento,
    initialState,
  );
  const errorId = `excluir-provento-${id}`;

  return (
    <form action={formAction} className="flex flex-col items-end gap-1">
      <input type="hidden" name="id" value={id} />
      <button
        type="submit"
        disabled={pending}
        aria-label={`Excluir provento ${ticker} de ${data}`}
        aria-describedby={state.error ? errorId : undefined}
        className="rounded-lg px-2 py-1 text-sm font-medium text-rose-700 hover:bg-rose-50 disabled:opacity-70 dark:text-rose-400 dark:hover:bg-rose-950"
      >
        {pending ? "Excluindo..." : "Excluir"}
      </button>
      {state.error ? (
        <FormMessage
          id={errorId}
          message={state.error}
          className="max-w-48 text-right text-xs"
        />
      ) : null}
    </form>
  );
}
