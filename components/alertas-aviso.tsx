"use client";

import {
  markAlertasVistos,
  type AlertaActionState,
} from "@/app/(app)/alertas/actions";
import { useActionState } from "react";

const initialState: AlertaActionState = {};

export function AlertasAviso({
  items,
}: {
  items: Array<{ id: string; texto: string }>;
}) {
  const [state, formAction, pending] = useActionState(
    markAlertasVistos,
    initialState,
  );

  if (items.length === 0) {
    return null;
  }

  return (
    <div className="border-b border-amber-200 bg-amber-50 dark:border-amber-900 dark:bg-amber-950">
      <div className="mx-auto flex w-full max-w-7xl flex-col gap-2 px-4 py-3 sm:flex-row sm:items-start sm:justify-between sm:px-6">
        <div className="text-sm text-amber-950 dark:text-amber-100">
          <p className="font-medium">Alerta de preço</p>
          <ul className="mt-1 flex flex-col gap-0.5">
            {items.map((item) => (
              <li key={item.id}>{item.texto}</li>
            ))}
          </ul>
        </div>
        <form action={formAction}>
          {items.map((item) => (
            <input key={item.id} type="hidden" name="id" value={item.id} />
          ))}
          <button
            type="submit"
            disabled={pending}
            className="rounded-lg px-2 py-1 text-sm font-medium text-amber-900 hover:bg-amber-100 disabled:opacity-70 dark:text-amber-100 dark:hover:bg-amber-900"
          >
            {pending ? "Fechando..." : "Fechar"}
          </button>
        </form>
      </div>
      {state.error ? (
        <p className="mx-auto w-full max-w-7xl px-4 pb-3 text-sm text-rose-700 sm:px-6 dark:text-rose-400">
          {state.error}
        </p>
      ) : null}
    </div>
  );
}
