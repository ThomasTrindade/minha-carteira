"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { APP_LINKS, isNavActive } from "@/components/nav-links";

const ICONS: Record<(typeof APP_LINKS)[number]["href"], string> = {
  "/dashboard": "▣",
  "/carteira": "▤",
  "/historico": "☰",
  "/analise": "◔",
  "/mercado": "◉",
  "/alertas": "⚑",
};

export function AppNav({ collapsed = false }: { collapsed?: boolean }) {
  const pathname = usePathname();

  return (
    <nav aria-label="Principal" className="flex flex-col gap-1">
      {APP_LINKS.map((link) => {
        const active = isNavActive(pathname, link.href);

        return (
          <Link
            key={link.href}
            href={link.href}
            aria-current={active ? "page" : undefined}
            aria-label={collapsed ? link.label : undefined}
            title={collapsed ? link.label : undefined}
            className="nav-link"
          >
            <span aria-hidden="true">{ICONS[link.href]}</span>
            <span className={`sidebar-label ${collapsed ? "sr-only" : ""}`.trim()}>
              {link.label}
            </span>
          </Link>
        );
      })}
    </nav>
  );
}
