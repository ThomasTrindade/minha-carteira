import type { ReactNode } from "react";

type Span = 3 | 4 | 6 | 8 | 9 | 12;

const MD_SPAN: Record<Span, string> = {
  3: "span-md-3",
  4: "span-md-4",
  6: "span-md-6",
  8: "span-md-8",
  9: "span-md-9",
  12: "",
};

const XL_SPAN: Record<Span, string> = {
  3: "span-xl-3",
  4: "span-xl-4",
  6: "span-xl-6",
  8: "span-xl-8",
  9: "span-xl-9",
  12: "",
};

export function PageGrid({
  children,
  className = "",
}: {
  children: ReactNode;
  className?: string;
}) {
  return <div className={`page-grid ${className}`.trim()}>{children}</div>;
}

export function GridItem({
  children,
  md = 12,
  xl = 12,
  className = "",
}: {
  children: ReactNode;
  md?: Span;
  xl?: Span;
  className?: string;
}) {
  return (
    <div className={`${MD_SPAN[md]} ${XL_SPAN[xl]} ${className}`.trim()}>
      {children}
    </div>
  );
}
