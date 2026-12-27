"use client";

import {
  addProvento,
  type ProventoFormState,
} from "@/app/(app)/analise/actions";
import { FormMessage } from "@/components/form-message";
import { useActionState } from "react";

const initialState: ProventoFormState = {};
const ERROR_ID = "provento-error";
const FIELD_CLASS = "field";

export function AddProventoForm({ defaultDate }: { defaultDate: string }) {
  const [state, formAction, pending] = useActionState(
    addProvento,
    initialState,
  );
  const invalid = Boolean(state.error);
  const describedBy = invalid ? ERROR_ID : undefined;

  return (
    <form
      action={formAction}
      className="ui-card grid gap-4 md:grid-cols-4"
    >
      <div className="flex flex-col gap-1.5">
        <label htmlFor="provento-ticker" className="text-sm font-medium">
          Ticker
        </label>
        <input
          id="provento-ticker"
          name="ticker"
          type="text"
          required
          autoComplete="off"
          defaultValue={state.ticker}
          placeholder="PETR4"
          aria-invalid={invalid}
          aria-describedby={describedBy}
          className={`${FIELD_CLASS} uppercase`}
        />
      </div>
      <div className="flex flex-col gap-1.5">
        <label htmlFor="provento-tipo" className="text-sm font-medium">
          Tipo
        </label>
        <select
          id="provento-tipo"
          name="tipo"
          required
          defaultValue={state.tipo ?? "dividendo"}
          aria-invalid={invalid}
          aria-describedby={describedBy}
          className={FIELD_CLASS}
        >
          <option value="dividendo">Dividendo</option>
          <option value="jcp">JCP</option>
          <option value="rendimento">Rendimento</option>
        </select>
      </div>
      <div className="flex flex-col gap-1.5">
        <label htmlFor="provento-valor" className="text-sm font-medium">
          Valor
        </label>
        <input
          id="provento-valor"
          name="valor"
          type="text"
          inputMode="decimal"
          required
          defaultValue={state.valor}
          placeholder="32,50"
          aria-invalid={invalid}
          aria-describedby={describedBy}
          className={FIELD_CLASS}
        />
      </div>
      <div className="flex flex-col gap-1.5">
        <label htmlFor="provento-data" className="text-sm font-medium">
          Data
        </label>
        <input
          id="provento-data"
          name="data"
          type="date"
          required
          defaultValue={state.data ?? defaultDate}
          aria-invalid={invalid}
          aria-describedby={describedBy}
          className={FIELD_CLASS}
        />
      </div>
      <div className="flex flex-col justify-end md:col-span-4">
        <button
          type="submit"
          disabled={pending}
          className="btn-primary md:w-48"
        >
          {pending ? "Salvando..." : "Registrar provento"}
        </button>
      </div>
      {state.error ? (
        <FormMessage
          id={ERROR_ID}
          message={state.error}
          className="md:col-span-4"
        />
      ) : null}
    </form>
  );
}
