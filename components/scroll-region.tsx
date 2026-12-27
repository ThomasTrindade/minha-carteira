import type { ReactNode } from "react";

export function ScrollRegion({
  label,
  children,
}: {
  label: string;
  children: ReactNode;
}) {
  return (
    <div
      className="overflow-x-auto rounded-[var(--radius-card)] border border-border bg-surface"
      tabIndex={0}
      role="region"
      aria-label={label}
    >
      {children}
    </div>
  );
}
