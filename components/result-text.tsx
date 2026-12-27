import { formatPercent, formatResult } from "@/lib/portfolio";

type ResultTextProps = {
  value: number;
  className?: string;
  format?: "currency" | "percent";
  showLabel?: boolean;
};

export function getResultTone(value: number) {
  return value > 0 ? "text-up" : value < 0 ? "text-down" : "text-muted";
}

export function getResultLabel(value: number) {
  if (value > 0) {
    return "Lucro";
  }

  if (value < 0) {
    return "Prejuízo";
  }

  return "Zero";
}

export function ResultText({
  value,
  className = "",
  format = "currency",
  showLabel = false,
}: ResultTextProps) {
  const formatted =
    format === "percent" ? formatPercent(value) : formatResult(value);
  const label = getResultLabel(value);

  return (
    <span className={`tabular-nums ${getResultTone(value)} ${className}`.trim()}>
      {showLabel ? (
        <span className="mr-2 text-sm font-medium">{label} </span>
      ) : (
        <span className="sr-only">{label} </span>
      )}
      {formatted}
    </span>
  );
}
