import type { Metadata } from "next";
import Link from "next/link";
import { LoadingStatus } from "@/components/loading-status";
import { OperacoesSchemaNotice } from "@/components/operacoes-schema-notice";
import { QuotesFallbackNotice } from "@/components/quotes-fallback-notice";
import { ResultText } from "@/components/result-text";
import { ScrollRegion } from "@/components/scroll-region";
import { avaliarAlertasComCotacoes } from "@/lib/alertas-avaliacao";
import { getUserPositions } from "@/lib/positions";
import {
  formatCurrency,
  formatQuantity,
  getPositionMetrics,
  hasQuote,
} from "@/lib/portfolio";
import { Suspense } from "react";

export const metadata: Metadata = {
  title: "Carteira",
};

async function CarteiraContent() {
  const { positions, quotesFallback, operacoesUnavailable } =
    await getUserPositions();
  await avaliarAlertasComCotacoes(positions);

  return (
    <div className="flex flex-col gap-6">
      <div>
        <h1 className="text-2xl font-semibold tracking-tight">Carteira</h1>
        <p className="mt-1 text-sm text-zinc-600 dark:text-zinc-300">
          Quantidade e preço médio vêm do histórico de operações. A cotação vem
          do mercado, com atraso.{" "}
          <Link
            href="/historico"
            className="font-medium text-emerald-700 hover:underline dark:text-emerald-400"
          >
            Registrar compra ou venda
          </Link>
        </p>
      </div>
      <OperacoesSchemaNotice show={operacoesUnavailable} />
      <QuotesFallbackNotice show={quotesFallback} />
      <section className="flex flex-col gap-3">
        <h2 className="text-lg font-semibold tracking-tight">Posições</h2>
        <ScrollRegion label="Tabela de posições da carteira">
          <table className="w-full min-w-[44rem] border-collapse text-left text-sm">
            <caption className="sr-only">
              Posições da carteira com quantidade, preço médio, cotação,
              resultado e variação
            </caption>
            <thead className="border-b border-zinc-200 text-xs uppercase tracking-wide text-zinc-600 dark:border-zinc-800 dark:text-zinc-300">
              <tr>
                <th scope="col" className="px-4 py-3 font-medium">
                  Ticker
                </th>
                <th scope="col" className="px-4 py-3 text-right font-medium">
                  Quantidade
                </th>
                <th scope="col" className="px-4 py-3 text-right font-medium">
                  Preço médio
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
                    colSpan={6}
                    className="px-4 py-8 text-center text-zinc-600 dark:text-zinc-300"
                  >
                    Nenhuma posição ainda. Registre uma compra no histórico.
                  </td>
                </tr>
              ) : (
                positions.map((position) => {
                  const quoted = hasQuote(position);
                  const metrics = quoted ? getPositionMetrics(position) : null;
                  const missingQuote = (
                    <span className="text-zinc-600 dark:text-zinc-300">
                      Sem cotação
                    </span>
                  );

                  return (
                    <tr
                      key={position.id}
                      className="border-b border-zinc-100 last:border-b-0 dark:border-zinc-900"
                    >
                      <td className="px-4 py-3 font-semibold">
                        <Link
                          href={`/ativo/${position.ticker}`}
                          className="text-emerald-700 hover:underline dark:text-emerald-400"
                        >
                          {position.ticker}
                        </Link>
                      </td>
                      <td className="px-4 py-3 text-right tabular-nums">
                        {formatQuantity(position.quantity)}
                      </td>
                      <td className="px-4 py-3 text-right tabular-nums">
                        {formatCurrency(position.averagePrice)}
                      </td>
                      <td className="px-4 py-3 text-right tabular-nums">
                        {quoted ? formatCurrency(position.quote) : missingQuote}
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
    </div>
  );
}

export default function CarteiraPage() {
  return (
    <Suspense fallback={<LoadingStatus>Carregando carteira...</LoadingStatus>}>
      <CarteiraContent />
    </Suspense>
  );
}
