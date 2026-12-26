import type { Metadata } from "next";
import { SignupForm } from "./signup-form";

export const instant = false;

export const metadata: Metadata = {
  title: "Cadastro",
};

export default function SignupPage() {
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
          Criar conta
        </h1>
        <p className="mt-2 mb-6 text-sm leading-6 text-zinc-600 dark:text-zinc-300">
          Use um e-mail e uma senha para acessar o painel e a carteira.
        </p>
        <SignupForm />
      </section>
    </main>
  );
}
