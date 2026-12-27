"use client";

import { signup, type AuthFormState } from "@/app/auth/actions";
import { FormMessage } from "@/components/form-message";
import Link from "next/link";
import { useActionState } from "react";

const initialState: AuthFormState = {};
const ERROR_ID = "cadastro-error";
const MESSAGE_ID = "cadastro-message";
const FIELD_CLASS = "field";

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
        className="btn-primary mt-2"
      >
        {pending ? "Criando conta..." : "Criar conta"}
      </button>
      <p className="text-center text-xs leading-5 text-muted">
        Já tem conta?{" "}
        <Link href="/login" className="link-accent">
          Entrar
        </Link>
      </p>
    </form>
  );
}
