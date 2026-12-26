import type { Metadata } from "next";
import { LoginForm } from "./login-form";

export const instant = false;

export const metadata: Metadata = {
  title: "Entrar",
};

export default function LoginPage() {
  return (
    <main
      id="conteudo"
      className="flex flex-1 items-center justify-center px-4 py-10"
    >
      <section className="w-full max-w-md rounded-2xl border border-zinc-200 bg-white p-6 shadow-sm dark:border-zinc-800 dark:bg-zinc-950 sm:p-8">
        <p className="text-sm font-medium text-emerald-700 dark:text-emerald-400">
          B3
        </p>
        <h1 className="mt-2 text-2xl font-semibold tracking-tight">
          Entrar na carteira
        </h1>
        <p className="mt-2 mb-6 text-sm leading-6 text-zinc-600 dark:text-zinc-300">
          Acompanhe o valor investido, a cotação atual e o resultado das suas
          ações.
        </p>
        <LoginForm />
      </section>
    </main>
  );
}
