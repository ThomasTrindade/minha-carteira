"use client";

import {
  deleteOperacao,
  type DeleteOperacaoState,
} from "@/app/(app)/historico/actions";
import { useActionState } from "react";

const initialState: DeleteOperacaoState = {};

export function DeleteOperacaoButton({ id }: { id: string }) {
  const [state, formAction, pending] = useActionState(
    deleteOperacao,
    initialState,
  );

  return (
    <form action={formAction} className="flex flex-col items-end gap-1">
      <input type="hidden" name="id" value={id} />
      <button
        type="submit"
        disabled={pending}
        className="rounded-lg px-2 py-1 text-sm font-medium text-rose-700 hover:bg-rose-50 disabled:opacity-70 dark:text-rose-400 dark:hover:bg-rose-950"
      >
        {pending ? "Excluindo..." : "Excluir"}
      </button>
      {state.error ? (
        <p className="max-w-48 text-right text-xs text-rose-700 dark:text-rose-400">
          {state.error}
        </p>
      ) : null}
    </form>
  );
}
