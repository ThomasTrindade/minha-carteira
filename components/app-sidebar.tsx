"use client";

import Link from "next/link";
import { useEffect, useLayoutEffect, useState } from "react";
import { AppNav } from "@/components/app-nav";
import { LogoutButton } from "@/components/logout-button";

const STORAGE_KEY = "minha-carteira-sidebar";

function readCollapsedPreference() {
  try {
    return window.localStorage.getItem(STORAGE_KEY) === "collapsed";
  } catch {
    return false;
  }
}

function writeCollapsedPreference(collapsed: boolean) {
  try {
    window.localStorage.setItem(
      STORAGE_KEY,
      collapsed ? "collapsed" : "expanded",
    );
  } catch {
    // Sem localStorage a barra continua utilizável só nesta sessão.
  }

  document.documentElement.setAttribute(
    "data-sidebar",
    collapsed ? "collapsed" : "expanded",
  );
}

export function AppSidebar() {
  const [collapsed, setCollapsed] = useState(false);

  useLayoutEffect(() => {
    writeCollapsedPreference(readCollapsedPreference());
  }, []);

  useEffect(() => {
    const stored = readCollapsedPreference();
    const frame = requestAnimationFrame(() => {
      setCollapsed(stored);
      writeCollapsedPreference(stored);
    });

    return () => cancelAnimationFrame(frame);
  }, []);

  function toggle() {
    setCollapsed((current) => {
      const next = !current;
      writeCollapsedPreference(next);
      return next;
    });
  }

  return (
    <aside
      id="barra-lateral"
      className="app-sidebar"
      data-collapsed={collapsed ? "true" : "false"}
    >
      <div className="mb-4 flex items-center justify-between gap-2">
        <Link
          href="/dashboard"
          className="sidebar-label text-base font-semibold tracking-tight"
        >
          Minha Carteira
        </Link>
        <button
          type="button"
          className="btn-ghost"
          aria-expanded={!collapsed}
          aria-controls="barra-lateral"
          aria-label={collapsed ? "Expandir navegação" : "Recolher navegação"}
          onClick={toggle}
        >
          {collapsed ? "»" : "«"}
        </button>
      </div>
      <AppNav collapsed={collapsed} />
      <div className="mt-auto pt-4">
        <LogoutButton collapsed={collapsed} />
      </div>
    </aside>
  );
}
