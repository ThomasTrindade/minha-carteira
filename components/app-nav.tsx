"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { LogoutButton } from "@/components/logout-button";

const LINKS = [
  { href: "/dashboard", label: "Painel" },
  { href: "/carteira", label: "Carteira" },
  { href: "/historico", label: "Histórico" },
  { href: "/analise", label: "Análise" },
  { href: "/mercado", label: "Mercado" },
  { href: "/alertas", label: "Alertas" },
] as const;

function isActive(pathname: string, href: string) {
  if (href === "/mercado") {
    return pathname === "/mercado" || pathname.startsWith("/ativo/");
  }

  return pathname === href;
}

export function AppNav() {
  const pathname = usePathname();

  return (
    <nav
      aria-label="Principal"
      className="flex flex-wrap items-center gap-1 text-sm font-medium"
    >
      {LINKS.map((link) => {
        const active = isActive(pathname, link.href);

        return (
          <Link
            key={link.href}
            href={link.href}
            aria-current={active ? "page" : undefined}
            className={`rounded-full px-3 py-1.5 ${
              active
                ? "bg-emerald-700 text-white"
                : "text-zinc-700 hover:bg-zinc-100 dark:text-zinc-200 dark:hover:bg-zinc-800"
            }`}
          >
            {link.label}
          </Link>
        );
      })}
      <LogoutButton />
    </nav>
  );
}
