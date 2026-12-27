import Link from "next/link";

export function AppHeader() {
  return (
    <header className="app-header">
      <Link
        href="/dashboard"
        className="text-base font-semibold tracking-tight md:hidden"
      >
        Minha Carteira
      </Link>
      <p className="hidden text-sm text-muted md:block">
        Monitor da carteira · cotações com atraso
      </p>
    </header>
  );
}
