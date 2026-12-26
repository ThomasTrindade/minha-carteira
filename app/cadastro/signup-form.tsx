"use client";

import { signup, type AuthFormState } from "@/app/auth/actions";
import { FormMessage } from "@/components/form-message";
import Link from "next/link";
import { useActionState } from "react";

const initialState: AuthFormState = {};
const ERROR_ID = "cadastro-error";
const MESSAGE_ID = "cadastro-message";
const FIELD_CLASS =
  "h-11 rounded-lg border border-zinc-300 bg-white px-3 text-base ring-emerald-600 focus:ring-2 dark:border-zinc-700 dark:bg-zinc-950";

export function SignupForm() {
  const [state, formAction, pending] = useActionState(signup, initialState);
  const invalid = Boolean(state.error);

  return (
    <form action={formAction} className="flex flex-col gap-4">
      <div className="flex flex-col gap-1.5">
        <label htmlFor="email" className="text-sm font-medium">
          E-mail
        </label>
        <input
          id="email"
          name="email"
          type="email"
          autoComplete="email"
          required
          placeholder="voce@email.com"
          aria-invalid={invalid}
          aria-describedby={invalid ? ERROR_ID : undefined}
          className={FIELD_CLASS}
        />
      </div>
      <div className="flex flex-col gap-1.5">
        <label htmlFor="password" className="text-sm font-medium">
          Senha
        </label>
        <input
          id="password"
          name="password"
          type="password"
          autoComplete="new-password"
          required
          minLength={6}
          placeholder="Mínimo de 6 caracteres"
          aria-invalid={invalid}
          aria-describedby={invalid ? ERROR_ID : undefined}
          className={FIELD_CLASS}
        />
      </div>
      {state.error ? (
        <FormMessage id={ERROR_ID} message={state.error} />
      ) : null}
      {state.message ? (
        <FormMessage
          id={MESSAGE_ID}
          message={state.message}
          tone="status"
        />
      ) : null}
      <button
        type="submit"
        disabled={pending}
        className="mt-2 h-11 rounded-lg bg-emerald-700 text-sm font-semibold text-white hover:bg-emerald-800 disabled:opacity-70"
      >
        {pending ? "Criando conta..." : "Criar conta"}
      </button>
      <p className="text-center text-xs leading-5 text-zinc-600 dark:text-zinc-300">
        Já tem conta?{" "}
        <Link href="/login" className="font-medium text-emerald-700 dark:text-emerald-400">
          Entrar
        </Link>
      </p>
    </form>
  );
}
