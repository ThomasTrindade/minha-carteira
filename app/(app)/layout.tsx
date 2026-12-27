import { AlertasAviso } from "@/components/alertas-aviso";
import { AppHeader } from "@/components/app-header";
import { AppMobileNav } from "@/components/app-mobile-nav";
import { AppSidebar } from "@/components/app-sidebar";
import { SiteFooter } from "@/components/site-footer";
import { getAlertasNaoVistos } from "@/lib/alertas-db";
import { formatCurrency } from "@/lib/portfolio";
import { requireUser } from "@/lib/supabase/auth";
import { Suspense } from "react";

async function AuthenticatedSidebar() {
  await requireUser();
  return <AppSidebar />;
}

async function AuthenticatedHeader() {
  await requireUser();
  return <AppHeader />;
}

async function AlertasAvisoLoader() {
  await requireUser();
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
    <div className="app-shell">
      <Suspense
        fallback={
          <aside
            className="app-sidebar"
            data-collapsed="false"
            aria-hidden="true"
          />
        }
      >
        <AuthenticatedSidebar />
      </Suspense>
      <div className="app-main-column">
        <Suspense fallback={<header className="app-header" />}>
          <AuthenticatedHeader />
        </Suspense>
        <Suspense fallback={null}>
          <AlertasAvisoLoader />
        </Suspense>
        <main id="conteudo" className="app-content">
          {children}
        </main>
        <SiteFooter />
        <Suspense fallback={null}>
          <AppMobileNav />
        </Suspense>
      </div>
    </div>
  );
}
