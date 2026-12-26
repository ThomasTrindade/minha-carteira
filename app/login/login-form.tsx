"use client";

import { login, type AuthFormState } from "@/app/auth/actions";
import { FormMessage } from "@/components/form-message";
import Link from "next/link";
import { useActionState } from "react";

const initialState: AuthFormState = {};
const ERROR_ID = "login-error";
const FIELD_CLASS =
  "h-11 rounded-lg border border-zinc-300 bg-white px-3 text-base ring-emerald-600 focus:ring-2 dark:border-zinc-700 dark:bg-zinc-950";

export function LoginForm() {
  const [state, formAction, pending] = useActionState(login, initialState);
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
          autoComplete="current-password"
          required
          placeholder="Sua senha"
          aria-invalid={invalid}
          aria-describedby={invalid ? ERROR_ID : undefined}
          className={FIELD_CLASS}
        />
      </div>
      {state.error ? (
        <FormMessage id={ERROR_ID} message={state.error} />
      ) : null}
      <button
        type="submit"
        disabled={pending}
        className="mt-2 h-11 rounded-lg bg-emerald-700 text-sm font-semibold text-white hover:bg-emerald-800 disabled:opacity-70"
      >
        {pending ? "Entrando..." : "Entrar"}
      </button>
      <p className="text-center text-xs leading-5 text-zinc-600 dark:text-zinc-300">
        Ainda não tem conta?{" "}
        <Link href="/cadastro" className="font-medium text-emerald-700 dark:text-emerald-400">
          Cadastre-se
        </Link>
      </p>
    </form>
  );
}
