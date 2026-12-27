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
  const toneClass = tone === "error" ? "text-down" : "text-up";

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
