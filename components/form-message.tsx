type FormMessageProps = {
  id: string;
  message: string;
  tone?: "error" | "status";
  className?: string;
};

export function FormMessage({
  id,
  message,
  tone = "error",
  className = "",
}: FormMessageProps) {
  const toneClass =
    tone === "error"
      ? "text-rose-700 dark:text-rose-400"
      : "text-emerald-800 dark:text-emerald-300";

  return (
    <p
      id={id}
      role={tone === "error" ? "alert" : "status"}
      className={`${className.includes("text-xs") ? "text-xs" : "text-sm"} ${toneClass} ${className}`.trim()}
    >
      {message}
    </p>
  );
}
