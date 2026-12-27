"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { useEffect, useId, useRef, useState } from "react";
import { LogoutButton } from "@/components/logout-button";
import {
  APP_LINKS,
  isNavActive,
  MOBILE_MORE_HREFS,
  MOBILE_PRIMARY_HREFS,
} from "@/components/nav-links";

const PRIMARY = APP_LINKS.filter((link) =>
  (MOBILE_PRIMARY_HREFS as readonly string[]).includes(link.href),
);
const MORE = APP_LINKS.filter((link) =>
  (MOBILE_MORE_HREFS as readonly string[]).includes(link.href),
);

export function AppMobileNav() {
  const pathname = usePathname();
  const [open, setOpen] = useState(false);
  const [menuPath, setMenuPath] = useState(pathname);
  const panelId = useId();
  const buttonRef = useRef<HTMLButtonElement>(null);
  const panelRef = useRef<HTMLDivElement>(null);
  const moreActive = MORE.some((link) => isNavActive(pathname, link.href));

  if (menuPath !== pathname) {
    setMenuPath(pathname);
    setOpen(false);
  }

  useEffect(() => {
    if (!open) {
      return;
    }

    const firstLink = panelRef.current?.querySelector<HTMLElement>("a, button");
    firstLink?.focus();

    function onKeyDown(event: KeyboardEvent) {
      if (event.key === "Escape") {
        event.preventDefault();
        setOpen(false);
        buttonRef.current?.focus();
      }
    }

    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, [open]);

  return (
    <>
      <nav aria-label="Principal móvel" className="app-mobile-nav">
        {PRIMARY.map((link) => {
          const active = isNavActive(pathname, link.href);

          return (
            <Link
              key={link.href}
              href={link.href}
              aria-current={active ? "page" : undefined}
              className={`flex flex-col items-center justify-center text-xs font-medium ${
                active ? "text-accent" : "text-foreground"
              }`}
            >
              {link.short}
            </Link>
          );
        })}
        <button
          ref={buttonRef}
          type="button"
          className={`flex flex-col items-center justify-center text-xs font-medium ${
            moreActive || open ? "text-accent" : "text-foreground"
          }`}
          aria-expanded={open}
          aria-controls={panelId}
          onClick={() => setOpen((current) => !current)}
        >
          Mais
        </button>
      </nav>
      {open ? (
        <div
          className="fixed inset-0 z-50 bg-black/50 md:hidden"
          onClick={() => {
            setOpen(false);
            buttonRef.current?.focus();
          }}
        >
          <div
            ref={panelRef}
            id={panelId}
            role="dialog"
            aria-modal="true"
            aria-label="Mais opções"
            className="absolute right-3 bottom-[calc(var(--mobile-nav-height)+0.75rem)] left-3 rounded-[var(--radius-card)] border border-border bg-surface p-4 shadow-[var(--shadow-card)]"
            onClick={(event) => event.stopPropagation()}
          >
            <div className="flex flex-col gap-2">
              {MORE.map((link) => {
                const active = isNavActive(pathname, link.href);

                return (
                  <Link
                    key={link.href}
                    href={link.href}
                    aria-current={active ? "page" : undefined}
                    className="nav-link"
                  >
                    {link.label}
                  </Link>
                );
              })}
              <LogoutButton />
            </div>
          </div>
        </div>
      ) : null}
    </>
  );
}
