"use client";

import {
  deleteAlerta,
  pauseAlerta,
  reactivateAlerta,
  type AlertaActionState,
} from "@/app/(app)/alertas/actions";
import { useActionState } from "react";

const initialState: AlertaActionState = {};

export function PauseAlertaButton({ id }: { id: string }) {
  const [state, formAction, pending] = useActionState(pauseAlerta, initialState);

  return (
    <form action={formAction} className="flex flex-col items-end gap-1">
      <input type="hidden" name="id" value={id} />
      <button
        type="submit"
        disabled={pending}
        className="rounded-lg px-2 py-1 text-sm font-medium text-zinc-700 hover:bg-zinc-100 disabled:opacity-70 dark:text-zinc-200 dark:hover:bg-zinc-800"
      >
        {pending ? "Pausando..." : "Pausar"}
      </button>
      {state.error ? (
        <p className="max-w-48 text-right text-xs text-rose-700 dark:text-rose-400">
          {state.error}
        </p>
      ) : null}
    </form>
  );
}

export function ReactivateAlertaButton({ id }: { id: string }) {
  const [state, formAction, pending] = useActionState(
    reactivateAlerta,
    initialState,
  );

  return (
    <form action={formAction} className="flex flex-col items-end gap-1">
      <input type="hidden" name="id" value={id} />
      <button
        type="submit"
        disabled={pending}
        className="rounded-lg px-2 py-1 text-sm font-medium text-emerald-700 hover:bg-emerald-50 disabled:opacity-70 dark:text-emerald-400 dark:hover:bg-emerald-950"
      >
        {pending ? "Reativando..." : "Reativar"}
      </button>
      <p className="max-w-56 text-right text-xs text-zinc-600 dark:text-zinc-400">
        Se o preço já passou do alvo, ele dispara na próxima avaliação.
      </p>
      {state.error ? (
        <p className="max-w-56 text-right text-xs text-rose-700 dark:text-rose-400">
          {state.error}
        </p>
      ) : null}
      {state.message ? (
        <p className="max-w-56 text-right text-xs text-zinc-600 dark:text-zinc-400">
          {state.message}
        </p>
      ) : null}
    </form>
  );
}

export function DeleteAlertaButton({ id }: { id: string }) {
  const [state, formAction, pending] = useActionState(
    deleteAlerta,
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
