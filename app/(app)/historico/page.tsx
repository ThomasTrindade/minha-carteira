import type { Metadata } from "next";
import { AddOperacaoForm } from "@/app/(app)/historico/add-operacao-form";
import { DeleteOperacaoButton } from "@/app/(app)/historico/delete-operacao-button";
import { TickerFilter } from "@/app/(app)/historico/ticker-filter";
import { FormMessage } from "@/components/form-message";
import { LoadingStatus } from "@/components/loading-status";
import { OperacoesSchemaNotice } from "@/components/operacoes-schema-notice";
import { ResultText } from "@/components/result-text";
import { ScrollRegion } from "@/components/scroll-region";
import { calcularCarteira, hojeSaoPaulo } from "@/lib/operacoes";
import { getUserOperacoes } from "@/lib/operacoes-db";
import { formatCurrency, formatQuantity } from "@/lib/portfolio";
import { isValidTicker, normalizeTicker } from "@/lib/ticker";
import { Suspense } from "react";

export const metadata: Metadata = {
  title: "Histórico",
};

type HistoricoPageProps = {
  searchParams: Promise<{ ticker?: string | string[] }>;
};

const dateFormatter = new Intl.DateTimeFormat("pt-BR", {
  timeZone: "UTC",
});

function formatOperacaoDate(value: string) {
  return dateFormatter.format(new Date(`${value}T00:00:00.000Z`));
}

async function HistoricoContent({ searchParams }: HistoricoPageProps) {
  const { ticker: rawTicker } = await searchParams;
  const requested = Array.isArray(rawTicker) ? rawTicker[0] : rawTicker;
  const filtro = requested ? normalizeTicker(requested) : "";
  const filtroInvalido = Boolean(filtro) && !isValidTicker(filtro);
  const tickerFiltro = filtroInvalido ? "" : filtro;

  const { operacoes: todas, unavailable } = await getUserOperacoes();
  const operacoes = tickerFiltro
    ? todas.filter((operacao) => operacao.ticker === tickerFiltro)
    : todas;
  const { realizado } = unavailable
    ? { realizado: 0 }
    : calcularCarteira(todas);

  return (
    <div className="flex flex-col gap-6">
      <div>
        <h1 className="text-2xl font-semibold tracking-tight">Histórico</h1>
        <p className="mt-1 text-sm text-zinc-600 dark:text-zinc-300">
          Compras e vendas da carteira. A posição e o preço médio saem deste
          histórico.
        </p>
      </div>
      <OperacoesSchemaNotice show={unavailable} />
      <article className="rounded-2xl border border-zinc-200 bg-white p-5 dark:border-zinc-800 dark:bg-zinc-950">
        <h2 className="text-sm font-medium text-zinc-600 dark:text-zinc-300">
          Resultado realizado
        </h2>
        <p className="mt-3 text-2xl font-semibold tracking-tight">
          <ResultText value={realizado} showLabel />
        </p>
        <p className="mt-2 text-xs text-zinc-600 dark:text-zinc-300">
          Soma das vendas: (preço da venda − preço médio antes da venda) ×
          quantidade.
        </p>
      </article>
      <AddOperacaoForm defaultDate={hojeSaoPaulo()} />
      <TickerFilter
        ticker={filtroInvalido ? filtro : tickerFiltro}
        invalid={filtroInvalido}
      />
      {filtroInvalido ? (
        <FormMessage
          id="filtro-ticker-error"
          message="Informe um ticker válido, como PETR4 ou BOVA11."
        />
      ) : null}
      <section className="flex flex-col gap-3">
        <h2 className="text-lg font-semibold tracking-tight">Operações</h2>
        <ScrollRegion label="Tabela de operações">
          <table className="w-full min-w-[48rem] border-collapse text-left text-sm">
            <caption className="sr-only">
              Histórico de compras e vendas
            </caption>
            <thead className="border-b border-zinc-200 text-xs uppercase tracking-wide text-zinc-600 dark:border-zinc-800 dark:text-zinc-300">
              <tr>
                <th scope="col" className="px-4 py-3 font-medium">
                  Data
                </th>
                <th scope="col" className="px-4 py-3 font-medium">
                  Ticker
                </th>
                <th scope="col" className="px-4 py-3 font-medium">
                  Tipo
                </th>
                <th scope="col" className="px-4 py-3 text-right font-medium">
                  Quantidade
                </th>
                <th scope="col" className="px-4 py-3 text-right font-medium">
                  Preço
                </th>
                <th scope="col" className="px-4 py-3 text-right font-medium">
                  Ações
                </th>
              </tr>
            </thead>
            <tbody>
              {operacoes.length === 0 ? (
                <tr>
                  <td
                    colSpan={6}
                    className="px-4 py-8 text-center text-zinc-600 dark:text-zinc-300"
                  >
                    {tickerFiltro
                      ? "Nenhuma operação para este ticker."
                      : "Nenhuma operação ainda. Registre uma compra acima."}
                  </td>
                </tr>
              ) : (
                operacoes.map((operacao) => {
                  const data = formatOperacaoDate(operacao.data);

                  return (
                    <tr
                      key={operacao.id}
                      className="border-b border-zinc-100 last:border-b-0 dark:border-zinc-900"
                    >
                      <td className="px-4 py-3 tabular-nums">{data}</td>
                      <td className="px-4 py-3 font-semibold">
                        {operacao.ticker}
                      </td>
                      <td className="px-4 py-3 capitalize">{operacao.tipo}</td>
                      <td className="px-4 py-3 text-right tabular-nums">
                        {formatQuantity(operacao.quantidade)}
                      </td>
                      <td className="px-4 py-3 text-right tabular-nums">
                        {formatCurrency(operacao.preco)}
                      </td>
                      <td className="px-4 py-3 text-right">
                        <DeleteOperacaoButton
                          id={operacao.id}
                          ticker={operacao.ticker}
                          data={data}
                        />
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

export default function HistoricoPage({ searchParams }: HistoricoPageProps) {
  return (
    <Suspense fallback={<LoadingStatus>Carregando histórico...</LoadingStatus>}>
      <HistoricoContent searchParams={searchParams} />
    </Suspense>
  );
}
