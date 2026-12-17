"use client";

import { useRouter } from "next/navigation";
import { FormEvent, useState } from "react";

export function LoginForm() {
  const router = useRouter();
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");

  function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    router.push("/dashboard");
  }

  return (
    <form onSubmit={handleSubmit} className="flex flex-col gap-4">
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
          value={email}
          onInvalid={(event) => {
            if (event.currentTarget.validity.valueMissing) {
              event.currentTarget.setCustomValidity("Informe seu e-mail");
            }
          }}
          onInput={(event) => {
            event.currentTarget.setCustomValidity("");
          }}
          onChange={(event) => setEmail(event.target.value)}
          placeholder="voce@email.com"
          className="h-11 rounded-lg border border-zinc-300 bg-white px-3 text-base outline-none ring-emerald-600 focus:ring-2 dark:border-zinc-700 dark:bg-zinc-950"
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
          value={password}
          onChange={(event) => setPassword(event.target.value)}
          placeholder="Sua senha"
          className="h-11 rounded-lg border border-zinc-300 bg-white px-3 text-base outline-none ring-emerald-600 focus:ring-2 dark:border-zinc-700 dark:bg-zinc-950"
        />
      </div>
      <button
        type="submit"
        className="mt-2 h-11 rounded-lg bg-emerald-700 text-sm font-semibold text-white hover:bg-emerald-800"
      >
        Entrar
      </button>
      <p className="text-center text-xs leading-5 text-zinc-500 dark:text-zinc-400">
        Demonstração: qualquer e-mail e senha abrem o painel.
      </p>
    </form>
  );
}
