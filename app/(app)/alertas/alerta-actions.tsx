"use client";

import {
  deleteAlerta,
  pauseAlerta,
  reactivateAlerta,
  type AlertaActionState,
} from "@/app/(app)/alertas/actions";
import { FormMessage } from "@/components/form-message";
import { useActionState } from "react";

const initialState: AlertaActionState = {};

type AlertaButtonProps = {
  id: string;
  ticker: string;
  condicao: string;
  precoAlvo: string;
};

function alertaNome({ ticker, condicao, precoAlvo }: AlertaButtonProps) {
  return `${ticker} ${condicao} de ${precoAlvo}`;
}

export function PauseAlertaButton(props: AlertaButtonProps) {
  const [state, formAction, pending] = useActionState(pauseAlerta, initialState);
  const errorId = `pausar-alerta-${props.id}`;

  return (
    <form action={formAction} className="flex flex-col items-end gap-1">
      <input type="hidden" name="id" value={props.id} />
      <button
        type="submit"
        disabled={pending}
        aria-label={`Pausar alerta ${alertaNome(props)}`}
        aria-describedby={state.error ? errorId : undefined}
        className="rounded-lg px-2 py-1 text-sm font-medium text-zinc-700 hover:bg-zinc-100 disabled:opacity-70 dark:text-zinc-200 dark:hover:bg-zinc-800"
      >
        {pending ? "Pausando..." : "Pausar"}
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

export function ReactivateAlertaButton(props: AlertaButtonProps) {
  const [state, formAction, pending] = useActionState(
    reactivateAlerta,
    initialState,
  );
  const errorId = `reativar-alerta-${props.id}`;
  const messageId = `reativar-alerta-msg-${props.id}`;
  const hintId = `reativar-alerta-hint-${props.id}`;

  return (
    <form action={formAction} className="flex flex-col items-end gap-1">
      <input type="hidden" name="id" value={props.id} />
      <button
        type="submit"
        disabled={pending}
        aria-label={`Reativar alerta ${alertaNome(props)}`}
        aria-describedby={`${hintId}${state.error ? ` ${errorId}` : ""}${state.message ? ` ${messageId}` : ""}`}
        className="rounded-lg px-2 py-1 text-sm font-medium text-emerald-700 hover:bg-emerald-50 disabled:opacity-70 dark:text-emerald-400 dark:hover:bg-emerald-950"
      >
        {pending ? "Reativando..." : "Reativar"}
      </button>
      <p
        id={hintId}
        className="max-w-56 text-right text-xs text-zinc-600 dark:text-zinc-300"
      >
        Se o preço já passou do alvo, ele dispara na próxima avaliação.
      </p>
      {state.error ? (
        <FormMessage
          id={errorId}
          message={state.error}
          className="max-w-56 text-right text-xs"
        />
      ) : null}
      {state.message ? (
        <FormMessage
          id={messageId}
          message={state.message}
          tone="status"
          className="max-w-56 text-right text-xs"
        />
      ) : null}
    </form>
  );
}

export function DeleteAlertaButton(props: AlertaButtonProps) {
  const [state, formAction, pending] = useActionState(
    deleteAlerta,
    initialState,
  );
  const errorId = `excluir-alerta-${props.id}`;

  return (
    <form action={formAction} className="flex flex-col items-end gap-1">
      <input type="hidden" name="id" value={props.id} />
      <button
        type="submit"
        disabled={pending}
        aria-label={`Excluir alerta ${alertaNome(props)}`}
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
