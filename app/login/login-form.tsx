"use client";

import { login, type AuthFormState } from "@/app/auth/actions";
import { FormMessage } from "@/components/form-message";
import Link from "next/link";
import { useActionState } from "react";

const initialState: AuthFormState = {};
const ERROR_ID = "login-error";
const FIELD_CLASS = "field";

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
        className="btn-primary mt-2"
      >
        {pending ? "Entrando..." : "Entrar"}
      </button>
      <p className="text-center text-xs leading-5 text-muted">
        Ainda não tem conta?{" "}
        <Link href="/cadastro" className="link-accent">
          Cadastre-se
        </Link>
      </p>
    </form>
  );
}
