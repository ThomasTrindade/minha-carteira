# Minha Carteira

Monitor educacional da carteira de ações da B3: login, posições, cotações com atraso, gráfico de candles, watchlist, histórico de operações, análise, proventos e alertas de preço.

**Aviso:** projeto educacional. Cotações com atraso. Não é recomendação de investimento.

## Site e conta demo

**Site:** [https://minha-carteira-devwill1.vercel.app](https://minha-carteira-devwill1.vercel.app)

- E-mail: `demo@minha-carteira.app`
- Senha: `DemoCarteira123`

A conta demo é compartilhada. Os dados são fictícios. Não insira dados reais.

A conta já tem 5 posições fictícias: PETR4, VALE3, ITUB4, WEGE3 e BBAS3.

## Funcionalidades

- Login e cadastro
- Carteira com quantidade, preço médio, cotação, resultado e variação
- Cotações da brapi.dev, com atraso
- Gráfico de candles com indicadores (SMA, Bollinger, RSI e MACD)
- Watchlist no Mercado
- Histórico de compras e vendas, com preço médio calculado a partir das operações
- Análise de alocação, custo, mapa de calor, resultado por ativo e proventos por mês
- Alertas de preço, avaliados ao abrir Painel, Carteira ou Mercado
- Ibovespa no Painel e no Mercado, e comparação do ativo com o índice
- Mercado hoje com maiores altas, maiores baixas e mais negociadas, e alocação por setor na Análise

## Tecnologias

- Next.js
- React
- TypeScript
- Tailwind CSS
- Supabase (Auth e Postgres com RLS)
- brapi.dev (cotações e histórico)
- lightweight-charts
- Recharts
- Vitest
- Playwright

## Como rodar local

1. Instale as dependências:

```bash
npm install
```

2. Copie [`.env.example`](.env.example) para `.env.local` e preencha as variáveis:

```
NEXT_PUBLIC_SUPABASE_URL=
NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY=
BRAPI_TOKEN=
MARKET_LIVE_ENABLED=
E2E_EMAIL=
E2E_PASSWORD=
E2E_EMAIL_2=
E2E_PASSWORD_2=
```

`NEXT_PUBLIC_SUPABASE_URL`, `NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY` e `BRAPI_TOKEN` são necessárias para o app. `MARKET_LIVE_ENABLED` é opcional e vale `true` quando está vazia; com `false`, o Ibovespa, a lista de mercado e as buscas de setor não fazem chamada nova à brapi. `E2E_EMAIL`, `E2E_PASSWORD`, `E2E_EMAIL_2` e `E2E_PASSWORD_2` entram só nos testes de ponta a ponta.

3. No painel do Supabase, em Authentication → URL Configuration, inclua `http://localhost:3000/**` nas Redirect URLs.

4. No SQL Editor de um projeto Supabase **novo e vazio**, rode [`supabase/schema.sql`](supabase/schema.sql) inteiro. O arquivo começa com `create table` de `posicoes` e `watchlist`; em um banco que já tem essas tabelas, o script completo falha.

5. Suba o servidor:

```bash
npm run dev
```

Abra [http://localhost:3000](http://localhost:3000).

## Testes

Testes unitários (Vitest):

```bash
npm test
```

Testes de ponta a ponta (Playwright), com mock da brapi:

Os testes Playwright usam duas contas exclusivas, diferentes da demo pública. A primeira cria e apaga só o ticker `TEST3`. A segunda só lê, no cenário de isolamento.

1. No painel do Supabase, em Authentication → Users, crie os dois usuários com **Auto Confirm User**.
2. Em `.env.local`, preencha `E2E_EMAIL`, `E2E_PASSWORD`, `E2E_EMAIL_2` e `E2E_PASSWORD_2`.
3. Instale o Chromium do Playwright:

```bash
npx playwright install chromium
```

4. Rode a suíte. O comando sobe `npm run dev` com `E2E_MOCK_BRAPI=1` e cotações fixas, para não chamar a brapi. Em produção (`NODE_ENV` ou `VERCEL_ENV`) o mock é ignorado.

```bash
npm run test:e2e
```

Não reaproveite um `npm run dev` já aberto: a suíte precisa do servidor com o mock. Cada teste limpa só as linhas de `TEST3` da primeira conta.

## Decisões técnicas

- **RLS, além da validação no app.** As tabelas ligam Row Level Security e policies por `user_id` em [`supabase/schema.sql`](supabase/schema.sql). As consultas ainda filtram o usuário autenticado, por exemplo em [`lib/operacoes-db.ts`](lib/operacoes-db.ts), [`lib/watchlist.ts`](lib/watchlist.ts), [`lib/proventos-db.ts`](lib/proventos-db.ts) e [`lib/alertas-db.ts`](lib/alertas-db.ts).
- **`getClaims()`, e não `getSession()`.** A sessão é lida com `getClaims()` em [`lib/supabase/auth.ts`](lib/supabase/auth.ts) e [`lib/supabase/proxy.ts`](lib/supabase/proxy.ts).
- **Token da brapi só no servidor.** `BRAPI_TOKEN` é lido em [`lib/quotes.ts`](lib/quotes.ts), [`lib/history.ts`](lib/history.ts), [`lib/ibov.ts`](lib/ibov.ts) e [`lib/mercado-lista.ts`](lib/mercado-lista.ts). O nome não usa o prefixo `NEXT_PUBLIC_`.
- **Cache e cota da brapi.** Cotações usam `revalidate` de 30 minutos em [`lib/quotes.ts`](lib/quotes.ts). O histórico usa `cacheLife` em [`lib/history.ts`](lib/history.ts). O Ibovespa usa o Data Cache do `fetch` em [`lib/ibov.ts`](lib/ibov.ts). A lista de mercado usa o mesmo Data Cache, com as regras de horário da cotação do índice, em [`lib/mercado-lista.ts`](lib/mercado-lista.ts). A busca de setor de papel fora dos 100 mais negociados fica 30 dias nesse cache. Chamadas iguais são agrupadas e um 429 entra em cooldown em [`lib/brapi-queue.ts`](lib/brapi-queue.ts).
- **Fallback “Sem cotação”, em vez de zero.** Cotação ausente fica `null` em [`lib/positions.ts`](lib/positions.ts) e [`lib/portfolio.ts`](lib/portfolio.ts). A interface mostra “Sem cotação”, por exemplo em [`app/(app)/carteira/page.tsx`](app/(app)/carteira/page.tsx).
- **Indicadores em funções puras testadas.** Os cálculos estão em [`lib/indicators.ts`](lib/indicators.ts) e os testes em [`lib/indicators.test.ts`](lib/indicators.test.ts).
- **Preço médio calculado das operações, com travas no banco.** Quantidade e preço médio saem de `calcularCarteira` em [`lib/operacoes.ts`](lib/operacoes.ts), usados por [`lib/positions.ts`](lib/positions.ts). O banco recusa data futura e saldo negativo em [`supabase/schema.sql`](supabase/schema.sql) (`operacoes_validar_linha` e `operacoes_saldo_nao_negativo`). Os testes do cálculo estão em [`lib/operacoes.test.ts`](lib/operacoes.test.ts).

## Limitações

- Sem cotação em tempo real
- Sem book de ofertas
- Sem envio de ordens
- Histórico de 3 meses no plano gratuito da brapi (`range=3mo` em [`lib/history.ts`](lib/history.ts))
- Alertas avaliados ao abrir o app (Painel, Carteira ou Mercado), sem disparo em segundo plano

## Segurança

Estes itens ficam fora do repositório:

- `.env.local`, ignorado pelo Git
- valores de `NEXT_PUBLIC_SUPABASE_URL`, `NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY` e `BRAPI_TOKEN`
- valores de `E2E_EMAIL`, `E2E_PASSWORD`, `E2E_EMAIL_2` e `E2E_PASSWORD_2`

[`.env.example`](.env.example) lista só os nomes, sem valor.

## Prints

Prints do site em produção, com a conta demo.

![Painel com mapa de calor](docs/screenshots/painel.png)

![Mercado com a faixa do Ibovespa](docs/screenshots/mercado.png)

![Gráfico de candles com indicadores](docs/screenshots/ativo.png)

![Ativo vs. Ibovespa](docs/screenshots/ativo-ibov.png)

![Análise com alocação e proventos](docs/screenshots/analise.png)

![Celular com a barra inferior](docs/screenshots/celular.png)
