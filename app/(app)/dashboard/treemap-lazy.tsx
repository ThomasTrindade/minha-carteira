"use client";

import type { BlocoTreemap } from "@/lib/graficos";
import dynamic from "next/dynamic";

const TreemapChart = dynamic(
  () =>
    import("@/app/(app)/analise/treemap-chart").then(
      (module) => module.TreemapChart,
    ),
  {
    ssr: false,
    loading: () => (
      <p className="text-sm text-muted">Carregando mapa de calor...</p>
    ),
  },
);

export function TreemapLazy({
  blocos,
  notaSemCotacao,
}: {
  blocos: BlocoTreemap[];
  notaSemCotacao: string | null;
}) {
  return <TreemapChart blocos={blocos} notaSemCotacao={notaSemCotacao} />;
}
