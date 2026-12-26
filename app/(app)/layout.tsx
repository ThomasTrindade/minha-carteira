import Link from "next/link";
import { AlertasAviso } from "@/components/alertas-aviso";
import { AppNav } from "@/components/app-nav";
import { getAlertasNaoVistos } from "@/lib/alertas-db";
import { formatCurrency } from "@/lib/portfolio";
import { requireUser } from "@/lib/supabase/auth";
import { Suspense } from "react";

async function AuthenticatedHeader() {
  await requireUser();

  return (
    <header className="border-b border-zinc-200 bg-white dark:border-zinc-800 dark:bg-zinc-950">
      <div className="mx-auto flex w-full max-w-7xl flex-col gap-3 px-4 py-4 sm:flex-row sm:items-center sm:justify-between sm:px-6">
        <Link href="/dashboard" className="text-lg font-semibold tracking-tight">
          Minha Carteira
        </Link>
        <AppNav />
      </div>
    </header>
  );
}

async function AlertasAvisoLoader() {
  await requireUser();
  // O aviso sai só do banco: disparado_em preenchido e visto_em nulo.
  const { alertas } = await getAlertasNaoVistos();

  if (alertas.length === 0) {
    return null;
  }

  return (
    <AlertasAviso
      items={alertas.map((alerta) => ({
        id: alerta.id,
        texto: `${alerta.ticker} ${alerta.condicao} de ${formatCurrency(alerta.precoAlvo)}`,
      }))}
    />
  );
}

export default function AppLayout({ children }: LayoutProps<"/">) {
  return (
    <div className="flex flex-1 flex-col">
      <Suspense
        fallback={
          <header className="border-b border-zinc-200 bg-white dark:border-zinc-800 dark:bg-zinc-950">
            <div className="mx-auto h-[4.5rem] w-full max-w-7xl px-4 py-4 sm:px-6" />
          </header>
        }
      >
        <AuthenticatedHeader />
      </Suspense>
      <Suspense fallback={null}>
        <AlertasAvisoLoader />
      </Suspense>
      <main
        id="conteudo"
        className="mx-auto w-full max-w-7xl flex-1 px-4 py-6 sm:px-6 sm:py-8"
      >
        {children}
      </main>
    </div>
  );
}
