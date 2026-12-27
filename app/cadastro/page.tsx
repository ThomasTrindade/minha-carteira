import type { Metadata } from "next";
import { SiteFooter } from "@/components/site-footer";
import { SignupForm } from "./signup-form";

export const instant = false;

export const metadata: Metadata = {
  title: "Cadastro",
};

export default function SignupPage() {
  return (
    <>
      <main
        id="conteudo"
        className="flex flex-1 items-center justify-center px-4 py-10"
      >
        <section className="ui-card w-full max-w-md sm:p-8">
          <p className="text-sm font-medium text-accent">B3</p>
          <h1 className="mt-2 text-2xl font-semibold tracking-tight">
            Criar conta
          </h1>
          <p className="reading mt-2 mb-6 text-sm leading-6 text-muted">
            Use um e-mail e uma senha para acessar o painel e a carteira.
          </p>
          <SignupForm />
        </section>
      </main>
      <SiteFooter />
    </>
  );
}
