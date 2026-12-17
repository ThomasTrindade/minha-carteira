import { formatResult } from "@/lib/portfolio";

type ResultTextProps = {
  value: number;
  className?: string;
};

export function ResultText({ value, className = "" }: ResultTextProps) {
  const tone =
    value > 0
      ? "text-emerald-700 dark:text-emerald-400"
      : value < 0
        ? "text-rose-700 dark:text-rose-400"
        : "text-zinc-600 dark:text-zinc-300";

  return (
    <span className={`tabular-nums ${tone} ${className}`.trim()}>
      {formatResult(value)}
    </span>
  );
}
