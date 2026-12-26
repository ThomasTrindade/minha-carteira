"use client";

import { useRouter } from "next/navigation";
import { useEffect, type ReactNode } from "react";

function isTypingTarget(target: EventTarget | null) {
  if (!(target instanceof HTMLElement)) {
    return false;
  }

  const tag = target.tagName;
  return (
    tag === "INPUT" ||
    tag === "TEXTAREA" ||
    tag === "SELECT" ||
    target.isContentEditable
  );
}

function isInsideMarketList(target: EventTarget | null) {
  return target instanceof HTMLElement && Boolean(target.closest("#market-list"));
}

export function MarketWorkspace({
  tickers,
  selectedTicker,
  list,
  chart,
  summary,
}: {
  tickers: string[];
  selectedTicker: string | null;
  list: ReactNode;
  chart: ReactNode;
  summary: ReactNode;
}) {
  const router = useRouter();

  useEffect(() => {
    function onKeyDown(event: KeyboardEvent) {
      if (event.key !== "ArrowUp" && event.key !== "ArrowDown") {
        return;
      }

      if (
        isTypingTarget(event.target) ||
        !isInsideMarketList(event.target) ||
        tickers.length === 0
      ) {
        return;
      }

      event.preventDefault();

      const currentIndex = selectedTicker
        ? tickers.indexOf(selectedTicker)
        : 0;
      const safeIndex = currentIndex >= 0 ? currentIndex : 0;
      const delta = event.key === "ArrowDown" ? 1 : -1;
      const nextIndex = (safeIndex + delta + tickers.length) % tickers.length;
      const nextTicker = tickers[nextIndex];

      if (!nextTicker || nextTicker === selectedTicker) {
        return;
      }

      router.push(`/mercado?ticker=${encodeURIComponent(nextTicker)}`);
    }

    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, [router, selectedTicker, tickers]);

  return (
    <div className="grid min-w-0 gap-4 overflow-x-hidden lg:grid-cols-[minmax(0,16rem)_minmax(0,1fr)_minmax(0,16rem)]">
      <section
        id="market-list"
        className="min-w-0 rounded-2xl border border-zinc-200 bg-white p-4 dark:border-zinc-800 dark:bg-zinc-950"
      >
        {list}
      </section>
      <section className="min-w-0 rounded-2xl border border-zinc-200 bg-white p-4 dark:border-zinc-800 dark:bg-zinc-950">
        {chart}
      </section>
      <section className="min-w-0 rounded-2xl border border-zinc-200 bg-white p-4 dark:border-zinc-800 dark:bg-zinc-950">
        {summary}
      </section>
    </div>
  );
}
