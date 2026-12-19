import { formatPercent, formatResult } from "@/lib/portfolio";

type ResultTextProps = {
  value: number;
  className?: string;
  format?: "currency" | "percent";
};

export function getResultTone(value: number) {
  return value > 0
    ? "text-emerald-700 dark:text-emerald-400"
    : value < 0
      ? "text-rose-700 dark:text-rose-400"
      : "text-zinc-600 dark:text-zinc-300";
}

export function ResultText({
  value,
  className = "",
  format = "currency",
}: ResultTextProps) {
  const formatted =
    format === "percent" ? formatPercent(value) : formatResult(value);

  return (
    <span className={`tabular-nums ${getResultTone(value)} ${className}`.trim()}>
      {formatted}
    </span>
  );
}
