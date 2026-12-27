"use client";

import {
  markAlertasVistos,
  type AlertaActionState,
} from "@/app/(app)/alertas/actions";
import { FormMessage } from "@/components/form-message";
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
    <div
      role="alert"
      className="border-b border-warning-border bg-warning-bg"
    >
      <div className="flex w-full flex-col gap-2 px-4 py-3 sm:flex-row sm:items-start sm:justify-between sm:px-6">
        <div className="text-sm text-warning-text">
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
            className="btn-ghost text-warning-text"
          >
            {pending ? "Fechando..." : "Fechar"}
          </button>
        </form>
      </div>
      {state.error ? (
        <FormMessage
          id="alertas-aviso-error"
          message={state.error}
          className="w-full px-4 pb-3 sm:px-6"
        />
      ) : null}
    </div>
  );
}
