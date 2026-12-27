"use client";

import {
  formatCurrency,
  formatPercent,
  formatQuantity,
  formatResult,
} from "@/lib/portfolio";
import { useEffect, useRef, useState } from "react";

type AnimatedNumberProps = {
  value: number;
  format?: "currency" | "result" | "percent" | "quantity";
  className?: string;
};

function formatValue(
  value: number,
  format: NonNullable<AnimatedNumberProps["format"]>,
) {
  if (format === "percent") {
    return formatPercent(value);
  }

  if (format === "result") {
    return formatResult(value);
  }

  if (format === "quantity") {
    return formatQuantity(value);
  }

  return formatCurrency(value);
}

function prefersReducedMotion() {
  return window.matchMedia("(prefers-reduced-motion: reduce)").matches;
}

export function AnimatedNumber({
  value,
  format = "currency",
  className = "",
}: AnimatedNumberProps) {
  const finalText = formatValue(value, format);
  const [display, setDisplay] = useState(finalText);
  const previousValue = useRef(value);

  useEffect(() => {
    const from = previousValue.current;
    previousValue.current = value;

    if (from === value) {
      return;
    }

    if (prefersReducedMotion() || !Number.isFinite(value)) {
      const frame = requestAnimationFrame(() => setDisplay(finalText));
      return () => cancelAnimationFrame(frame);
    }

    const duration = 700;
    const start = performance.now();
    let frame = 0;

    const tick = (now: number) => {
      if (prefersReducedMotion()) {
        setDisplay(finalText);
        return;
      }

      const progress = Math.min((now - start) / duration, 1);
      const eased = 1 - (1 - progress) ** 3;
      setDisplay(formatValue(from + (value - from) * eased, format));

      if (progress < 1) {
        frame = requestAnimationFrame(tick);
      } else {
        setDisplay(finalText);
      }
    };

    frame = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(frame);
  }, [finalText, format, value]);

  return (
    <span className={`tabular-nums ${className}`.trim()}>
      <span aria-hidden="true">{display}</span>
      <span className="sr-only">{finalText}</span>
    </span>
  );
}
