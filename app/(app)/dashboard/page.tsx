import type { Metadata } from "next";
import Link from "next/link";
import { TreemapLazy } from "@/app/(app)/dashboard/treemap-lazy";
import { AnimatedNumber } from "@/components/animated-number";
import { GridItem, PageGrid } from "@/components/page-grid";
import { PageSkeleton } from "@/components/page-skeleton";
import { OperacoesSchemaNotice } from "@/components/operacoes-schema-notice";
import { IbovFaixa, IbovFaixaSkeleton } from "@/components/ibov-faixa";
import { QuotesFallbackNotice } from "@/components/quotes-fallback-notice";
import { ResultText } from "@/components/result-text";
import { ScrollRegion } from "@/components/scroll-region";
import { UiCard } from "@/components/ui-card";
import { avaliarAlertasComCotacoes } from "@/lib/alertas-avaliacao";
import { alocacaoPorAtivo, notaSemCotacao } from "@/lib/analise";
import { dadosTreemap } from "@/lib/graficos";
import { getUserPositions } from "@/lib/positions";
import {
  formatCurrency,
  getInvestedValue,
  getPortfolioSummary,
  getPositionMetrics,
  hasQuote,
} from "@/lib/portfolio";
import { Suspense } from "react";

export const metadata: Metadata = {
  title: "Painel",
};

async function DashboardContent() {
  const { positions, quotesFallback, realizedResult, operacoesUnavailable } =
    await getUserPositions();
  await avaliarAlertasComCotacoes(positions);
  const quotedPositions = positions.filter(hasQuote);
  const missingQuoteCount = positions.length - quotedPositions.length;
  const invested = positions.reduce(
    (total, position) => total + getInvestedValue(position),
    0,
  );
  const summary = getPortfolioSummary(quotedPositions);
  const alocacao = alocacaoPorAtivo(positions);
  const treemap = dadosTreemap(positions);
  const notaCotacao = notaSemCotacao(alocacao.semCotacao);

  return (
    <div className="flex flex-col gap-6">
      <div>
        <h1 className="text-2xl font-semibold tracking-tight">Painel</h1>
        <p className="reading mt-1 text-sm text-muted">
          {positions.length}{" "}
          {positions.length === 1 ? "posição" : "posições"} na carteira.
          {missingQuoteCount > 0 ? ` ${missingQuoteCount} sem cotação.` : ""}
        </p>
      </div>
      <OperacoesSchemaNotice show={operacoesUnavailable} />
      <QuotesFallbackNotice show={quotesFallback} />
      <PageGrid>
        <GridItem md={6} xl={3}>
          <UiCard>
            <h2 className="text-sm font-medium text-muted">Valor investido</h2>
            <p className="mt-3 text-2xl font-semibold tracking-tight">
              <AnimatedNumber value={invested} />
            </p>
            <p className="mt-2 text-xs text-muted">Quantidade × preço médio</p>
          </UiCard>
        </GridItem>
        <GridItem md={6} xl={3}>
          <UiCard>
            <h2 className="text-sm font-medium text-muted">Valor atual</h2>
            <p className="mt-3 text-2xl font-semibold tracking-tight">
              <AnimatedNumber value={summary.current} />
            </p>
            <p className="mt-2 text-xs text-muted">
              {missingQuoteCount > 0
                ? "Quantidade × cotação de mercado, só posições com cotação"
                : "Quantidade × cotação de mercado"}
            </p>
          </UiCard>
        </GridItem>
        <GridItem md={6} xl={3}>
          <UiCard>
            <h2 className="text-sm font-medium text-muted">
              Resultado não realizado
            </h2>
            <p className="mt-3 text-2xl font-semibold tracking-tight">
              <ResultText value={summary.result} showLabel />
            </p>
            <p className="mt-2 text-sm font-medium">
              <ResultText value={summary.returnRate} format="percent" />
            </p>
            <p className="mt-2 text-xs text-muted">
              {missingQuoteCount > 0
                ? "Rentabilidade das posições com cotação · valor atual − valor investido"
                : "Rentabilidade total · valor atual − valor investido"}
            </p>
          </UiCard>
        </GridItem>
        <GridItem md={6} xl={3}>
          <UiCard>
            <h2 className="text-sm font-medium text-muted">
              Resultado realizado
            </h2>
            <p className="mt-3 text-2xl font-semibold tracking-tight">
              <ResultText value={realizedResult} showLabel />
            </p>
            <p className="mt-2 text-xs text-muted">
              Lucro ou prejuízo já apurado nas vendas
            </p>
          </UiCard>
        </GridItem>
        <GridItem>
          <UiCard>
            <h2 className="text-sm font-medium text-muted">Mapa de calor</h2>
            <p className="reading mt-1 text-xs text-muted">
              Mapa de calor pelo valor de mercado das posições com cotação.
            </p>
            {notaCotacao ? (
              <p className="mt-2 text-sm text-muted">{notaCotacao}</p>
            ) : null}
            <div className="mt-4">
              <TreemapLazy blocos={treemap.blocos} notaSemCotacao={null} />
            </div>
          </UiCard>
        </GridItem>
        <GridItem>
          <section className="flex flex-col gap-3">
            <h2 className="text-lg font-semibold tracking-tight">Posições</h2>
            <ScrollRegion label="Tabela resumida de posições do painel">
              <table className="w-full min-w-[36rem] border-collapse text-left text-sm">
                <caption className="sr-only">
                  Posições da carteira com cotação, resultado e variação
                </caption>
                <thead className="border-b border-border text-xs uppercase tracking-wide text-muted">
                  <tr>
                    <th scope="col" className="px-4 py-3 font-medium">
                      Ticker
                    </th>
                    <th scope="col" className="px-4 py-3 text-right font-medium">
                      Cotação
                    </th>
                    <th scope="col" className="px-4 py-3 text-right font-medium">
                      Resultado
                    </th>
                    <th scope="col" className="px-4 py-3 text-right font-medium">
                      Variação
                    </th>
                  </tr>
                </thead>
                <tbody>
                  {positions.length === 0 ? (
                    <tr>
                      <td
                        colSpan={4}
                        className="px-4 py-8 text-center text-muted"
                      >
                        Nenhuma posição ainda. Registre uma compra no histórico.
                      </td>
                    </tr>
                  ) : (
                    positions.map((position) => {
                      const quoted = hasQuote(position);
                      const metrics = quoted
                        ? getPositionMetrics(position)
                        : null;
                      const missingQuote = (
                        <span className="text-muted">Sem cotação</span>
                      );

                      return (
                        <tr key={position.id} className="table-row last:border-b-0">
                          <td className="px-4 py-3 font-semibold">
                            <Link
                              href={`/ativo/${position.ticker}`}
                              className="link-accent"
                            >
                              {position.ticker}
                            </Link>
                          </td>
                          <td className="px-4 py-3 text-right tabular-nums">
                            {quoted
                              ? formatCurrency(position.quote)
                              : missingQuote}
                          </td>
                          <td className="px-4 py-3 text-right font-medium">
                            {metrics ? (
                              <ResultText value={metrics.result} />
                            ) : (
                              missingQuote
                            )}
                          </td>
                          <td className="px-4 py-3 text-right font-medium">
                            {metrics ? (
                              <ResultText
                                value={metrics.variation}
                                format="percent"
                              />
                            ) : (
                              missingQuote
                            )}
                          </td>
                        </tr>
                      );
                    })
                  )}
                </tbody>
              </table>
            </ScrollRegion>
          </section>
        </GridItem>
      </PageGrid>
    </div>
  );
}

export default function DashboardPage() {
  return (
    <div className="flex flex-col gap-6">
      <Suspense fallback={<IbovFaixaSkeleton />}>
        <IbovFaixa />
      </Suspense>
      <Suspense fallback={<PageSkeleton label="Carregando painel..." />}>
        <DashboardContent />
      </Suspense>
    </div>
  );
}
