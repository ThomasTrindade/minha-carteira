"use client";

import type {
  BarraResultado,
  BlocoTreemap,
  SerieProventosMes,
} from "@/lib/graficos";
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

const ResultadoChart = dynamic(
  () =>
    import("@/app/(app)/analise/resultado-chart").then(
      (module) => module.ResultadoChart,
    ),
  {
    ssr: false,
    loading: () => (
      <p className="text-sm text-muted">Carregando resultado por ativo...</p>
    ),
  },
);

const ProventosMesChart = dynamic(
  () =>
    import("@/app/(app)/analise/proventos-mes-chart").then(
      (module) => module.ProventosMesChart,
    ),
  {
    ssr: false,
    loading: () => (
      <p className="text-sm text-muted">Carregando proventos por mês...</p>
    ),
  },
);

export function AnaliseChartsLazy({
  blocos,
  barras,
  serieProventos,
  notaSemCotacao,
  semLancamentos,
  proventosIndisponiveis,
}: {
  blocos: BlocoTreemap[];
  barras: BarraResultado[];
  serieProventos: SerieProventosMes;
  notaSemCotacao: string | null;
  semLancamentos: boolean;
  proventosIndisponiveis: boolean;
}) {
  return (
    <section className="page-grid">
      <article className="ui-card span-md-6">
        <h2 className="text-sm font-medium text-muted">Mapa de calor</h2>
        <p className="reading mt-1 text-xs text-muted">
          Tamanho pelo valor de mercado. A cor segue o resultado ou a variação
          do dia, sempre com sinal e valor.
        </p>
        <div className="mt-4">
          <TreemapChart blocos={blocos} notaSemCotacao={notaSemCotacao} />
        </div>
      </article>
      <article className="ui-card span-md-6">
        <h2 className="text-sm font-medium text-muted">Resultado por ativo</h2>
        <p className="reading mt-1 text-xs text-muted">
          Lucro ou prejuízo não realizado das posições com cotação.
        </p>
        <div className="mt-4">
          <ResultadoChart barras={barras} />
        </div>
      </article>
      <article className="ui-card">
        <h2 className="text-sm font-medium text-muted">Proventos por mês</h2>
        <p className="reading mt-1 text-xs text-muted">
          Soma dos lançamentos em cada mês do ano corrente.
        </p>
        <div className="mt-4">
          <ProventosMesChart
            serie={serieProventos}
            semLancamentos={semLancamentos}
            indisponivel={proventosIndisponiveis}
          />
        </div>
      </article>
    </section>
  );
}
