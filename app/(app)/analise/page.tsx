import type { Metadata } from "next";
import { AddProventoForm } from "@/app/(app)/analise/add-provento-form";
import { AnaliseCharts } from "@/app/(app)/analise/analise-charts";
import { AnaliseChartsLazy } from "@/app/(app)/analise/analise-charts-lazy";
import { DeleteProventoButton } from "@/app/(app)/analise/delete-provento-button";
import { PageSkeleton } from "@/components/page-skeleton";
import { OperacoesSchemaNotice } from "@/components/operacoes-schema-notice";
import { ProventosSchemaNotice } from "@/components/proventos-schema-notice";
import { QuotesFallbackNotice } from "@/components/quotes-fallback-notice";
import { ResultText } from "@/components/result-text";
import { ScrollRegion } from "@/components/scroll-region";
import {
  alocacaoPorAtivo,
  notaSemCotacao,
  resultadosAnalise,
  serieValorInvestido,
  totaisProventos,
} from "@/lib/analise";
import {
  dadosResultadoPorAtivo,
  dadosTreemap,
  serieProventosPorMes,
} from "@/lib/graficos";
import { hojeSaoPaulo } from "@/lib/operacoes";
import { getUserOperacoes } from "@/lib/operacoes-db";
import { alocacaoPorSetor } from "@/lib/mercado-lista-regras";
import { getSetoresDaCarteira } from "@/lib/mercado-lista";
import { getUserPositions } from "@/lib/positions";
import { formatCurrency } from "@/lib/portfolio";
import { labelProventoTipo } from "@/lib/proventos";
import { getUserProventos } from "@/lib/proventos-db";
import { Suspense } from "react";

export const metadata: Metadata = {
  title: "Análise",
};

const dateFormatter = new Intl.DateTimeFormat("pt-BR", {
  timeZone: "UTC",
});

function formatDate(value: string) {
  return dateFormatter.format(new Date(`${value}T00:00:00.000Z`));
}

async function AnaliseContent() {
  const [
    { positions, quotesFallback, realizedResult, operacoesUnavailable },
    { operacoes, unavailable: operacoesLeituraIndisponivel },
    { proventos, unavailable: proventosUnavailable },
  ] = await Promise.all([
    getUserPositions(),
    getUserOperacoes(),
    getUserProventos(),
  ]);

  const hoje = hojeSaoPaulo();
  const ano = Number(hoje.slice(0, 4));
  const alocacao = alocacaoPorAtivo(positions);
  const setores = await getSetoresDaCarteira(positions);
  const alocacaoSetor =
    setores.status === "ok"
      ? alocacaoPorSetor(positions, setores.setorPorTicker)
      : { fatias: [], total: 0, semCotacao: alocacao.semCotacao };
  let pontosCusto: ReturnType<typeof serieValorInvestido> = [];

  if (!operacoesUnavailable && !operacoesLeituraIndisponivel) {
    try {
      pontosCusto = serieValorInvestido(operacoes);
    } catch {
      pontosCusto = [];
    }
  }
  const totais = totaisProventos(proventos, ano);
  const resultados = resultadosAnalise(
    positions,
    realizedResult,
    proventosUnavailable ? 0 : totais.total,
  );
  const notaCotacao = notaSemCotacao(alocacao.semCotacao);
  const custoIndisponivel =
    operacoesUnavailable || operacoesLeituraIndisponivel;
  const treemap = dadosTreemap(positions);
  const barrasResultado = dadosResultadoPorAtivo(positions);
  const serieProventos = serieProventosPorMes(
    proventosUnavailable ? [] : proventos,
    ano,
  );

  return (
    <div className="flex flex-col gap-6">
      <div>
        <h1 className="text-2xl font-semibold tracking-tight">Análise</h1>
        <p className="reading mt-1 text-sm text-muted">
          Alocação pelo valor de mercado, evolução do custo e proventos
          lançados na carteira.
        </p>
      </div>
      <OperacoesSchemaNotice show={operacoesUnavailable} />
      <ProventosSchemaNotice show={proventosUnavailable} />
      <QuotesFallbackNotice show={quotesFallback} />
      {notaCotacao ? (
        <p className="text-sm text-muted">{notaCotacao}</p>
      ) : null}
      <section className="page-grid">
        <article className="ui-card span-md-6 span-xl-3">
          <h2 className="text-sm font-medium text-muted">
            Resultado não realizado
          </h2>
          <p className="mt-3 text-2xl font-semibold tracking-tight">
            <ResultText value={resultados.naoRealizado} showLabel />
          </p>
          <p className="mt-2 text-sm font-medium">
            <ResultText value={resultados.rentabilidade} format="percent" />
          </p>
          <p className="mt-2 text-xs text-muted">
            Valor atual − valor investido, só posições com cotação
          </p>
        </article>
        <article className="ui-card span-md-6 span-xl-3">
          <h2 className="text-sm font-medium text-muted">
            Resultado realizado
          </h2>
          <p className="mt-3 text-2xl font-semibold tracking-tight">
            <ResultText value={resultados.realizado} showLabel />
          </p>
          <p className="mt-2 text-xs text-muted">
            Lucro ou prejuízo já apurado nas vendas
          </p>
        </article>
        <article className="ui-card span-md-6 span-xl-3">
          <h2 className="text-sm font-medium text-muted">
            Resultado
          </h2>
          <p className="mt-3 text-2xl font-semibold tracking-tight">
            <ResultText value={resultados.resultado} showLabel />
          </p>
          <p className="mt-2 text-xs text-muted">
            Não realizado + realizado, sem proventos
          </p>
        </article>
        <article className="ui-card span-md-6 span-xl-3">
          <h2 className="text-sm font-medium text-muted">
            Com proventos
          </h2>
          {proventosUnavailable ? (
            <>
              <p className="mt-3 text-2xl font-semibold tracking-tight text-muted">
                —
              </p>
              <p className="mt-2 text-xs text-muted">
                Os proventos entram nesta linha depois do SQL no banco
              </p>
            </>
          ) : (
            <>
              <p className="mt-3 text-2xl font-semibold tracking-tight">
                <ResultText value={resultados.comProventos} showLabel />
              </p>
              <p className="mt-2 text-sm font-medium">
                <ResultText
                  value={resultados.rentabilidadeComProventos}
                  format="percent"
                />
              </p>
              <p className="mt-2 text-xs text-muted">
                Resultado + proventos recebidos
              </p>
            </>
          )}
        </article>
      </section>
      <AnaliseCharts
        fatias={alocacao.fatias}
        fatiasSetor={alocacaoSetor.fatias}
        pontos={pontosCusto}
        notaSemCotacao={notaCotacao}
        notaLimiteSetor={setores.status === "ok" ? setores.notaLimite : null}
        setoresIndisponiveis={setores.status !== "ok"}
        custoIndisponivel={custoIndisponivel}
      />
      <AnaliseChartsLazy
        blocos={treemap.blocos}
        barras={barrasResultado}
        serieProventos={serieProventos}
        notaSemCotacao={notaCotacao}
        semLancamentos={!proventosUnavailable && proventos.length === 0}
        proventosIndisponiveis={proventosUnavailable}
      />
      <section className="flex flex-col gap-4">
        <div>
          <h2 className="text-lg font-semibold tracking-tight">Proventos</h2>
          <p className="mt-1 text-sm text-muted">
            Dividendos, JCP e rendimentos lançados manualmente.
          </p>
        </div>
        <div className="page-grid">
          <article className="ui-card span-md-6">
            <h3 className="text-sm font-medium text-muted">
              Total recebido
            </h3>
            <p className="mt-3 text-2xl font-semibold tracking-tight tabular-nums">
              {proventosUnavailable ? "—" : formatCurrency(totais.total)}
            </p>
          </article>
          <article className="ui-card span-md-6">
            <h3 className="text-sm font-medium text-muted">
              Recebido em {ano}
            </h3>
            <p className="mt-3 text-2xl font-semibold tracking-tight tabular-nums">
              {proventosUnavailable ? "—" : formatCurrency(totais.noAno)}
            </p>
          </article>
        </div>
        {proventosUnavailable ? null : (
          <AddProventoForm defaultDate={hoje} />
        )}
        <ScrollRegion label="Totais de proventos por ativo">
          <table className="w-full min-w-[36rem] border-collapse text-left text-sm">
            <caption className="sr-only">
              Totais de proventos por ativo no ano e no acumulado
            </caption>
            <thead className="border-b border-border text-xs uppercase tracking-wide text-muted">
              <tr>
                <th scope="col" className="px-4 py-3 font-medium">
                  Ativo
                </th>
                <th scope="col" className="px-4 py-3 text-right font-medium">
                  No ano
                </th>
                <th scope="col" className="px-4 py-3 text-right font-medium">
                  Total
                </th>
              </tr>
            </thead>
            <tbody>
              {totais.porAtivo.length === 0 ? (
                <tr>
                  <td
                    colSpan={3}
                    className="px-4 py-8 text-center text-muted"
                  >
                    {proventosUnavailable
                      ? "Totais indisponíveis até o SQL de proventos."
                      : "Nenhum provento lançado ainda."}
                  </td>
                </tr>
              ) : (
                totais.porAtivo.map((item) => (
                  <tr
                    key={item.ticker}
                    className="table-row last:border-b-0"
                  >
                    <td className="px-4 py-3 font-semibold">{item.ticker}</td>
                    <td className="px-4 py-3 text-right tabular-nums">
                      {formatCurrency(item.noAno)}
                    </td>
                    <td className="px-4 py-3 text-right tabular-nums">
                      {formatCurrency(item.total)}
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </ScrollRegion>
        <ScrollRegion label="Lançamentos de proventos">
          <table className="w-full min-w-[40rem] border-collapse text-left text-sm">
            <caption className="sr-only">
              Lista de dividendos, JCP e rendimentos lançados
            </caption>
            <thead className="border-b border-border text-xs uppercase tracking-wide text-muted">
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
                  Valor
                </th>
                <th scope="col" className="px-4 py-3 text-right font-medium">
                  Ações
                </th>
              </tr>
            </thead>
            <tbody>
              {proventos.length === 0 ? (
                <tr>
                  <td
                    colSpan={5}
                    className="px-4 py-8 text-center text-muted"
                  >
                    {proventosUnavailable
                      ? "Lista indisponível até o SQL de proventos."
                      : "Nenhum lançamento ainda."}
                  </td>
                </tr>
              ) : (
                proventos.map((provento) => {
                  const data = formatDate(provento.data);

                  return (
                    <tr
                      key={provento.id}
                      className="table-row last:border-b-0"
                    >
                      <td className="px-4 py-3 tabular-nums">{data}</td>
                      <td className="px-4 py-3 font-semibold">
                        {provento.ticker}
                      </td>
                      <td className="px-4 py-3">
                        {labelProventoTipo(provento.tipo)}
                      </td>
                      <td className="px-4 py-3 text-right tabular-nums">
                        {formatCurrency(provento.valor)}
                      </td>
                      <td className="px-4 py-3 text-right">
                        {proventosUnavailable ? null : (
                          <DeleteProventoButton
                            id={provento.id}
                            ticker={provento.ticker}
                            data={data}
                          />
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

export default function AnalisePage() {
  return (
    <Suspense fallback={<PageSkeleton label="Carregando análise..." />}>
      <AnaliseContent />
    </Suspense>
  );
}
