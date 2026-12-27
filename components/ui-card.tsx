import type { ReactNode } from "react";

export function UiCard({
  children,
  className = "",
  as: Tag = "article",
}: {
  children: ReactNode;
  className?: string;
  as?: "article" | "section" | "div";
}) {
  return <Tag className={`ui-card ${className}`.trim()}>{children}</Tag>;
}
