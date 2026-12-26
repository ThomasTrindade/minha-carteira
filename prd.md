# PRD — Minha Carteira e auditoria técnica

**Projeto:** Minha Carteira  
**Data da auditoria:** 26 de dezembro de 2026  
**Escopo:** produto atual, arquitetura, rotas, PostgreSQL, autenticação, cotações, alertas, validação, secrets, dependências, organização e testes  
**Restrições desta revisão:** o SQL de `alertas` foi gravado no repositório e ainda não estava aplicado no banco hospedado no momento da verificação no browser; migrations continuam manuais; dependências não foram atualizadas.

Este documento descreve o estado do produto depois da Fase 5A (alertas de preço) e registra a auditoria técnica correspondente.

---

## 1. Resumo executivo

Minha Carteira é um monitor educacional da carteira de ações da B3. O app autentica no servidor, isola dados com RLS e cobre painel, carteira, histórico de operações, análise, mercado com watchlist, página do ativo e alertas de preço.

Os riscos principais que permanecem:

1. schema aplicado à mão no SQL Editor, sem pasta de migrations, e RLS do banco hospedado ainda não conferido policy a policy nesta revisão;
2. o bloco de `alertas` ainda precisa ser rodado no projeto hospedado para a tela e o disparo funcionarem;
3. ausência de limite de tentativas em login, cadastro e Server Actions;
4. política de senha fraca;
5. credenciais de demonstração publicadas no README.

Não foi encontrada falha crítica explorável só pelo código, **desde que** o RLS descrito em `supabase/schema.sql` esteja realmente ativo no banco. A maior incerteza continua sendo essa conferência operacional.

---

## 2. Contexto do produto

O fluxo atual cobre:

- cadastro e login;
- painel com valor investido, valor atual, resultado não realizado e realizado;
- carteira somente leitura, calculada a partir do histórico de operações;
- registro e exclusão de compras e vendas;
- proventos e gráficos de análise;
- mercado com watchlist, gráfico e resumo;
- página do ativo com candles e indicadores;
- alertas de preço dentro do app, avaliados quando o usuário abre Painel, Carteira ou Mercado.

Stack:

- Framework: Next.js 16.5.3
- Linguagem: TypeScript
- Banco: PostgreSQL (via Supabase)
- Cotações: brapi.dev, com atraso
- Testes unitários: Vitest

---

## 3. Arquitetura atual

### 3.1 Visão geral

A aplicação é um monólito Next.js com App Router, React 19.3.1, TypeScript em modo `strict` e Tailwind CSS 4.

Não existe backend separado. Páginas, Server Components, Server Actions e um Route Handler vivem no mesmo processo.

| Caminho | Responsabilidade |
|---|---|
| `app/` | Rotas, layouts, formulários e Server Actions |
| `app/(app)/` | Área autenticada |
| `lib/` | Acesso a dados, cotações, cálculos, alertas e clientes Supabase |
| `components/` | UI compartilhada |
| `supabase/` | SQL manual, sem pasta de migrations |
| `proxy.ts` | Renovação de sessão e redirecionamentos |
| `.env.example` | Nomes das variáveis de ambiente, sem valores |

### 3.2 Fluxo de uma tela autenticada

1. O `proxy` lê o cookie de sessão e redireciona rotas protegidas quando não há claims.
2. O layout autenticado chama `requireUser()`.
3. A página carrega os dados do usuário no Supabase.
4. Painel, Carteira e Mercado buscam cotações com `getQuotes()`, cache de 30 minutos.
5. Nessas três telas, os alertas ativos são avaliados com as cotações já carregadas.
6. O layout lê no banco os alertas disparados ainda não vistos e mostra um aviso discreto.

### 3.3 Decisões de arquitetura observadas

- Mutações usam Server Actions, não uma API REST própria.
- O banco é acessado pelo cliente Supabase (PostgREST + Auth), não por driver PostgreSQL direto.
- Autorização de dados depende de RLS no Postgres, com checagens extras na aplicação.
- Cotações, histórico, operações, proventos e alertas de banco ficam em módulos `server-only`.
- Cache Components e Partial Prefetching estão ligados em `next.config.ts`.
- Alertas não criam chamada nova à brapi: a avaliação reusa a carga da tela.

### 3.4 Pontos positivos da base

- TypeScript em modo `strict`.
- Token da brapi só no servidor (`BRAPI_TOKEN`, sem prefixo `NEXT_PUBLIC_`).
- Módulos de dados marcados com `server-only`.
- Server Actions revalidam autenticação por conta própria com `requireUser()` (`getClaims()` + redirect).
- Consultas filtram `user_id` além do RLS.
- Login devolve mensagem genérica (`E-mail ou senha inválidos.`).
- Redirect de confirmação de e-mail restringe `next` ao mesmo host.
- `.env.local` está no `.gitignore`.
- Há testes Vitest das regras puras, inclusive alertas.

---

## 4. Rotas e endpoints

Não existe `app/api`. A superfície HTTP continua pequena.

### 4.1 Páginas e Route Handler

| Rota | Tipo | Auth | Função |
|---|---|---|---|
| `/` | Page | Pública | Redireciona para `/login` |
| `/login` | Page | Pública | Formulário de entrada |
| `/cadastro` | Page | Pública | Formulário de cadastro |
| `/dashboard` | Page | Protegida | Resumo da carteira e avaliação de alertas da carteira |
| `/carteira` | Page | Protegida | Lista posições e avalia alertas da carteira |
| `/historico` | Page | Protegida | Compras e vendas |
| `/analise` | Page | Protegida | Alocação, custo e proventos |
| `/mercado` | Page | Protegida | Watchlist, gráfico e avaliação de alertas da carteira e da watchlist |
| `/alertas` | Page | Protegida | Criar, pausar, reativar e excluir alertas |
| `/ativo/[ticker]` | Page | Protegida | Candles e indicadores, só para ticker da carteira ou da watchlist |
| `/auth/confirm` | Route Handler GET | Pública | Confirma e-mail via `token_hash` |

### 4.2 Server Actions

Server Actions do Next.js são invocáveis por POST direto, não só pela UI. Por isso cada action precisa da própria autenticação e autorização.

| Action | Arquivo | Auth exigida | Função |
|---|---|---|---|
| `login` | `app/auth/actions.ts` | Pública | Entra com e-mail e senha |
| `signup` | `app/auth/actions.ts` | Pública | Cria conta |
| `logout` | `app/auth/actions.ts` | Sessão atual | Encerra sessão |
| `addOperacao` | `app/(app)/historico/actions.ts` | `requireUser()` | Registra compra ou venda |
| `deleteOperacao` | `app/(app)/historico/actions.ts` | `requireUser()` | Exclui operação |
| `addProvento` | `app/(app)/analise/actions.ts` | `requireUser()` | Registra provento |
| `deleteProvento` | `app/(app)/analise/actions.ts` | `requireUser()` | Exclui provento |
| `addToWatchlist` | `app/(app)/mercado/actions.ts` | `requireUser()` | Inclui ticker na watchlist |
| `removeFromWatchlist` | `app/(app)/mercado/actions.ts` | `requireUser()` | Remove ticker da watchlist |
| `addAlerta` | `app/(app)/alertas/actions.ts` | `requireUser()` | Cria alerta |
| `pauseAlerta` | `app/(app)/alertas/actions.ts` | `requireUser()` | Pausa alerta em vigília |
| `reactivateAlerta` | `app/(app)/alertas/actions.ts` | `requireUser()` | Reativa e limpa o disparo |
| `deleteAlerta` | `app/(app)/alertas/actions.ts` | `requireUser()` | Exclui alerta |
| `markAlertasVistos` | `app/(app)/alertas/actions.ts` | `requireUser()` | Marca o aviso como visto |

A carteira não tem mais Server Actions próprias. Posição nasce e muda pelo histórico.

### 4.3 O que não existe hoje

- edição direta de posição;
- recuperação de senha;
- endpoint próprio de cotações;
- health check;
- API REST de carteira;
- painel administrativo;
- push, e-mail ou job em segundo plano para alertas.

### 4.4 Proteção de rotas no proxy

`proxy.ts` chama `updateSession()` em praticamente todas as rotas, exceto estáticos.

Regras atuais:

- sem usuário em `/dashboard`, `/carteira`, `/historico`, `/analise`, `/mercado`, `/alertas` ou `/ativo` → redireciona para `/login`;
- com usuário em `/login` ou `/cadastro` → redireciona para `/dashboard`;
- `/` não é tratada como protegida; a própria página redireciona para `/login`.

O proxy é uma checagem otimista. Páginas, layout e actions também chamam `requireUser()`, o que está correto.

---

## 5. Conexão com PostgreSQL

### 5.1 Como a aplicação fala com o banco

A aplicação **não abre conexão direta** com o PostgreSQL. Não há `pg`, Prisma, Drizzle nem `DATABASE_URL`.

```text
Next.js
  → @supabase/ssr + @supabase/supabase-js
    → HTTPS (Auth + PostgREST do Supabase)
      → PostgreSQL
```

| Arquivo | Uso |
|---|---|
| `lib/supabase/server.ts` | Server Components, Server Actions e Route Handler, com cookies |
| `lib/supabase/proxy.ts` | Renovação de sessão no proxy |
| `lib/supabase/client.ts` | Cliente de browser; **hoje sem uso** |
| `lib/supabase/env.ts` | Lê URL e chave pública do Supabase |
| `lib/supabase/auth.ts` | `getAuthClaims()` e `requireUser()` |

A chave usada é a pública do Supabase. Isolamento entre usuários depende de **RLS**. Não há `service_role` no código da aplicação.

### 5.2 Schema versionado no repositório

`supabase/schema.sql` descreve:

- `posicoes` (legado, usado se `operacoes` ainda não existir);
- `watchlist`, com teto de 10;
- `operacoes`, com saldo não negativo e data não futura;
- `proventos`, com data não futura;
- `alertas`, com teto de 10 ativos no INSERT e no UPDATE.

Campos de `alertas`:

- `id` UUID
- `user_id` UUID, default `auth.uid()`, FK para `auth.users` com `ON DELETE CASCADE`
- `ticker` com check `^[A-Z]{4}[0-9]{1,2}$`
- `condicao` (`acima` ou `abaixo`)
- `preco_alvo` numeric `> 0`
- `ativo` boolean default true
- `disparado_em` timestamptz null
- `visto_em` timestamptz null, para o aviso do layout
- `created_at` timestamptz
- unique `(user_id, ticker, condicao, preco_alvo)`
- índice `(user_id, ativo)`

Estados na UI:

- **Vigiando:** `ativo = true` e `disparado_em` nulo
- **Pausado:** `ativo = false` e `disparado_em` nulo
- **Disparado em &lt;data&gt;:** `disparado_em` preenchido; o disparo também coloca `ativo = false`

### 5.3 RLS descrito no SQL

Para cada tabela de usuário, o SQL:

- liga RLS;
- revoga acesso de `anon` e `authenticated`;
- concede SELECT, INSERT, UPDATE e DELETE só para `authenticated`;
- restringe SELECT, UPDATE e DELETE a `(select auth.uid()) = user_id`;
- restringe INSERT com `WITH CHECK`;
- no UPDATE, usa `USING` e `WITH CHECK`.

SELECT e DELETE no Postgres só aceitam `USING`. `WITH CHECK` vale em INSERT e UPDATE.

O trigger `alertas_enforce_limit` usa `security invoker`, `search_path = public` e advisory lock por usuário. Reativar um alerta também conta no teto de 10.

### 5.4 Limitação importante desta auditoria

O banco hospedado **não foi inspecionado** policy a policy. O README pede para colar o SQL no SQL Editor. Não há histórico de migration no repositório.

Na verificação local de 26/12/2026, `/alertas` mostrou o aviso de schema: o bloco de `alertas` ainda não estava no banco. Painel, Carteira e Mercado continuaram abrindo.

Há dois arquivos SQL: `schema.sql` (fonte atual) e `posicoes.sql` (recorte antigo). Se um for editado e o outro não, a documentação diverge.

---

## 6. Autenticação, sessões e permissões

### 6.1 Provedor

Autenticação por e-mail e senha no **Supabase Auth**.

Cadastro exige e-mail e senha; senha mínima de 6 caracteres. Login em falha devolve mensagem genérica. Logout chama `signOut()` e redireciona para `/login`.

### 6.2 Sessão

- Cookie gerenciado por `@supabase/ssr`.
- O proxy chama `supabase.auth.getClaims()`.
- Páginas e actions chamam `requireUser()`, também via `getClaims()`.
- Com Cache Components, `getAuthClaims()` espera `io()` antes de validar o JWT.

Padrão de cookies da biblioteca `@supabase/ssr`: `path: "/"`, `sameSite: "lax"`, `httpOnly: false`, `maxAge` de 400 dias.

### 6.3 Camadas de proteção

1. Proxy bloqueia as rotas autenticadas sem claims.
2. Layout autenticado chama `requireUser()`.
3. Leituras e Server Actions chamam `requireUser()`.
4. RLS no banco restringe linhas por `user_id`.
5. Mutações ainda filtram `id` e `user_id` na query.

### 6.4 Modelo de permissão

Há um único papel: usuário autenticado dono dos próprios dados.

Não há admin, compartilhamento, MFA nem recuperação de senha.

### 6.5 Lacunas de sessão

- `getClaims()` valida o JWT, mas não consulta o Auth a cada request.
- Confirmação de e-mail depende da configuração do projeto Supabase.
- Não há fluxo de “esqueci minha senha”.

---

## 7. Alertas de preço (Fase 5A)

### 7.1 Comportamento

- Só tickers da carteira ou da watchlist.
- Comparação estrita: `acima` dispara se cotação &gt; alvo; `abaixo` se cotação &lt; alvo. Igual ao alvo não dispara.
- Posição ou item **Sem cotação** nunca dispara.
- Avaliação só em Painel, Carteira e Mercado, com as cotações já carregadas.
- Painel e Carteira só carregam tickers da carteira. Ticker só da watchlist é avaliado no Mercado.
- Disparo é idempotente: `update ... where id = ... and ativo = true`. Update com 0 linhas é ignorado. Update com erro vai para o console do servidor, não mostra aviso e mantém `ativo = true` para reavaliar depois.
- O aviso no layout lê só o banco (`disparado_em` preenchido e `visto_em` nulo). Fechar o aviso grava `visto_em`.
- Reativar limpa `disparado_em` e `visto_em` e avisa que, se o preço já passou do alvo, o alerta dispara na próxima avaliação.
- Em `/alertas`, a nota fixa diz que os alertas são verificados com cotações de até 30 minutos de atraso, quando o usuário abre Painel, Carteira ou Mercado. Alerta de ativo só da watchlist mostra “Avaliado em /mercado”.

### 7.2 Arquivos da Fase 5A

| Arquivo | Papel |
|---|---|
| `supabase/schema.sql` | Tabela, RLS, grants, policies, índice e trigger de teto |
| `lib/alertas.ts` | Regras puras de condição, estado e pendências |
| `lib/alertas.test.ts` | Vitest: acima, abaixo, igual ao alvo, cotação nula |
| `lib/alertas-db.ts` | Leitura, disparo idempotente e avisos não vistos |
| `lib/alertas-avaliacao.ts` | Avalia com cotações já carregadas, sem nova chamada à brapi |
| `app/(app)/alertas/page.tsx` | Tela `/alertas` |
| `app/(app)/alertas/actions.ts` | Criar, pausar, reativar, excluir e marcar visto |
| `app/(app)/alertas/add-alerta-form.tsx` | Formulário de criação |
| `app/(app)/alertas/alerta-actions.tsx` | Botões de pausar, reativar e excluir |
| `components/alertas-aviso.tsx` | Aviso discreto no topo |
| `components/alertas-schema-notice.tsx` | Aviso quando a tabela ainda não existe |
| `app/(app)/layout.tsx` | Link Alertas e aviso |
| `lib/supabase/proxy.ts` | Protege `/alertas` |
| `app/(app)/dashboard/page.tsx` | Avalia com cotações da carteira |
| `app/(app)/carteira/page.tsx` | Avalia com cotações da carteira |
| `app/(app)/mercado/page.tsx` | Avalia com cotações da carteira e da watchlist |

### 7.3 Três pontos de falha

1. SQL não aplicado no projeto hospedado: a tela mostra o aviso de schema e o disparo não ocorre.
2. Cache de cotação de até 30 minutos, e avaliação só em Painel, Carteira e Mercado: o disparo atrasa; ticker só da watchlist não dispara no Painel/Carteira. A tela `/alertas` informa esse atraso e marca esses alertas com “Avaliado em /mercado”.
3. Duas abas avaliando ao mesmo tempo: o update com `ativo = true` evita disparo duplo. Zero linhas afetadas é ignorado. Erro de update fica no console do servidor, sem aviso, e o alerta segue ativo para a próxima avaliação. O aviso sempre é lido do banco.

---

## 8. Problemas encontrados, vulnerabilidades e criticidade

Escala:

- **Crítico:** exploração imediata com impacto alto e evidência direta.
- **Alto:** risco relevante de segurança, dados ou de evoluir o sistema às cegas.
- **Médio:** falha real, com impacto limitado ou dependente de outra condição.
- **Baixo:** higiene, manutenção ou risco residual.

Nenhum item foi classificado como Crítico **com base apenas no código**, porque o RLS do SQL está bem escrito. A1 permanece Alto porque o banco real não foi conferido policy a policy.

### 8.1 Alto

#### A1. RLS do banco hospedado não verificado e schema sem migration

**Onde:** `supabase/schema.sql`, `supabase/posicoes.sql`, README.

**Explicação:** o repositório descreve um RLS correto, mas a aplicação depende de SQL colado à mão. Sem inspecionar policies, grants e advisors do banco real, não dá para garantir que `anon` está bloqueado e que cada policy existe. O bloco de `alertas` ainda precisa ser aplicado.

**Impacto:** se o RLS não estiver ativo, a Data API do Supabase pode expor ou permitir alteração de dados de outros usuários.

**Recomendação:** conferir o projeto hospedado e passar a versionar o schema com migrations. Rodar o bloco de alertas no SQL Editor.

#### A2. Sem limite de tentativas em login, cadastro e Server Actions

**Onde:** `app/auth/actions.ts` e as actions autenticadas.

**Impacto:** tentativa de senha em massa; abuso de cadastro; com uma conta válida, muitas cargas de carteira e cotações.

**Recomendação:** rate limit por IP e por e-mail; manter os tetos de watchlist e alertas; captcha se o cadastro continuar público.

#### A3. Senha mínima de 6 caracteres

**Onde:** `app/auth/actions.ts`.

**Recomendação:** mínimo de 10 a 12 caracteres, bloqueio de senhas comuns e fluxo de recuperação de senha.

#### A4. Credenciais de demonstração no README

**Onde:** `README.md`.

**Recomendação:** senha forte só em ambiente de demo, ou conta demo somente leitura. Rotacionar a senha se o site estiver ou ficar público.

### 8.2 Médio

#### M1. Cadastro devolve `error.message` do Supabase

O login usa texto genérico. O cadastro devolve a mensagem original do provedor, o que pode enumerar e-mail.

#### M2. Sem headers de segurança na aplicação

Não há CSP, `X-Frame-Options`/`frame-ancestors`, `Referrer-Policy` nem `Permissions-Policy` em `next.config.ts`. O cookie de sessão continua legível por JavaScript.

#### M3. Superfície PostgREST além da UI

Quem tiver a chave pública e um JWT válido pode chamar `/rest/v1/` direto. Com o RLS do SQL, o usuário só vê e altera os próprios dados.

#### M4. Números financeiros em `Number` e sem teto

Quantidade, preço e `preco_alvo` são `numeric` no banco e `number` no JavaScript, sem máximo declarado.

#### M5. Cotações sequenciais, sem teto de tickers da carteira

Cada ticker gera um request à brapi, em fila, com timeout de 8 segundos. Watchlist e alertas ativos têm teto de 10; a carteira não tem teto equivalente no banco.

#### M6. Sem tratamento global de erro

Não há `error.tsx`, `not-found.tsx` de aplicação além do `notFound()` do ativo, nem `global-error.tsx`.

#### M7. Validação de e-mail só no HTML

As Server Actions de login e cadastro só exigem campos não vazios.

#### M8. Confirmação de e-mail com `type` sem allowlist

O handler faz cast de `type` para `EmailOtpType`. O redirect `next` está restrito ao mesmo host.

#### M9. Alertas dependem da visita a três telas

Não há job, push nem avaliação em `/alertas`. O usuário só vê o disparo depois de abrir Painel, Carteira ou Mercado, e o aviso pode aparecer na navegação seguinte se o layout ler o banco antes do disparo da página.

### 8.3 Baixo

| ID | Problema | Recomendação |
|---|---|---|
| B1 | `lib/supabase/client.ts` sem uso | Remover ou passar a usar de forma consciente. |
| B2 | `.env.example` e ambiente local podem divergir no nome da chave | Alinhar exemplo, README e ambiente. O código aceita publishable e anon key. |
| B3 | `server-only` importado sem declaração explícita no `package.json` | Declarar a dependência. |
| B4 | SQL duplicado (`schema.sql` e `posicoes.sql`) | Manter uma única fonte de verdade. |
| B5 | Sem CI | Pipeline com lint, typecheck e testes. |
| B6 | `/` sempre vai para `/login` | Redirecionar `/` conforme a sessão. |
| B7 | README e prints desatualizados | Atualizar texto e capturas para histórico, análise, mercado e alertas. |
| B8 | Sem tipos gerados do banco | Gerar tipos do schema Supabase. |
| B9 | Dependências com `^` | Pinar versões de runtime e atualizar com intenção. |
| B10 | Testes só das regras puras | Faltam testes de Server Actions, proxy e RLS. |

Itens da auditoria de 23/12 que **deixaram de valer**:

- ausência total de testes (A5 antigo): agora há Vitest e `npm test`;
- exclusão silenciosa de posição: a carteira não exclui posição direto; o histórico devolve erro;
- actions `addPosition` / `deletePosition`: não existem mais.

---

## 9. Validação e tratamento de erros

### 9.1 O que já está bem feito

- Ticker normalizado para maiúsculas e validado com o mesmo padrão do banco.
- Números positivos rejeitam notação científica; vírgula decimal é aceita.
- UUID de exclusão e de pausa/reativação é validado.
- Unique e tetos do banco viram mensagem amigável (`23505`, `P0001`).
- Falha da brapi não derruba a carteira: o ativo aparece como “Sem cotação”.
- Insert não envia `user_id` pelo cliente; o banco usa `auth.uid()`.
- Alerta recusa ticker fora da carteira e da watchlist.
- Tabela ausente vira aviso para rodar o SQL, sem derrubar Painel, Carteira ou Mercado.

### 9.2 O que falta

- schema de validação compartilhado (Zod ou similar);
- teto de quantidade, preço e preço alvo;
- validação de e-mail no servidor;
- mensagens genéricas no cadastro;
- boundary de erro global.

---

## 10. Credenciais e informações sensíveis

- `.env.local` está no `.gitignore` e não deve ser versionado.
- Só `.env.example` está versionado, sem valores.
- Não há `service_role` no código.
- `BRAPI_TOKEN` fica no servidor.
- A chave Supabase pública no browser é esperada nesse modelo, **desde que** o RLS esteja ativo.
- README expõe a senha da conta demo (A4).

Esta revisão não publicou valores de `.env.local` e não alterou o banco hospedado.

---

## 11. Dependências e segurança de supply chain

`npm audit` local em 26/12/2026: **0 vulnerabilidades**.

| Pacote | Versão no `package.json` |
|---|---|
| `next` | 16.5.3 |
| `react` / `react-dom` | 19.3.1 |
| `@supabase/ssr` | ^0.12.7 |
| `@supabase/supabase-js` | ^2.120.1 |
| `vitest` | ^5.1.2 |
| `tailwindcss` | 4.3.3 |

O risco atual de dependência é baixo. O risco futuro está no `^` de pacotes Supabase e no CLI `supabase` como devDependency.

---

## 12. Organização e manutenção do código

A base continua legível. A separação `app` / `lib` / `components` funciona para o tamanho atual.

Pontos de atrito:

- schema fora do fluxo de migration;
- dois SQLs;
- cliente browser morto;
- flags `cacheComponents` e `partialPrefetching` exigem cuidado com auth;
- README desatualizado em relação às telas atuais;
- testes cobrem regras puras, não o fluxo autenticado ponta a ponta.

---

## 13. Cobertura de testes

`npm test` em 26/12/2026: 6 arquivos, 52 testes, todos passando.

Arquivos:

- `lib/alertas.test.ts`
- `lib/operacoes.test.ts`
- `lib/analise.test.ts`
- `lib/market-list.test.ts`
- `lib/proventos.test.ts`
- `lib/indicators.test.ts`

Ainda não há teste de Server Actions, proxy, RLS nem e2e.

---

## 14. Plano de melhorias priorizado

1. Rodar o bloco de `alertas` no SQL Editor e conferir RLS, grants e policies de todas as tabelas.
2. Trocar aplicação manual de SQL por migrations versionadas e uma única fonte de schema.
3. Rate limit em login/cadastro.
4. Endurecer senha e criar recuperação de senha.
5. Tirar ou rotacionar a senha demo do README se o deploy for ou ficar público.
6. Testes de actions, proxy e RLS.
7. Mensagens genéricas no cadastro e validação de e-mail no servidor.
8. Headers de segurança e CSP.
9. Tipos `numeric` com precisão e tetos.
10. CI com lint, typecheck e testes.
11. Atualizar README e prints.

---

## 15. Conclusão

A arquitetura continua um BFF simples: Next.js no meio, Supabase Auth + PostgREST no fundo, RLS como fronteira real de dados.

A Fase 5A acrescenta alertas dentro do app, sem push e sem chamada nova à brapi. O disparo depende da visita a Painel, Carteira ou Mercado e do SQL aplicado no banco.

O que ainda impede tratar o projeto como pronto para crescer é operacional: schema colado à mão, RLS do banco não conferido nesta revisão, auth sem throttling e senha fraca.

---

## 16. Inventário rápido dos arquivos analisados

- `package.json`, `package-lock.json`, `next.config.ts`, `tsconfig.json`, `eslint.config.mjs`, `vitest.config.mts`
- `proxy.ts`
- `app/layout.tsx`, `app/page.tsx`, `app/globals.css`
- `app/login/*`, `app/cadastro/*`, `app/auth/actions.ts`, `app/auth/confirm/route.ts`
- `app/(app)/layout.tsx`, `dashboard`, `carteira`, `historico`, `analise`, `mercado`, `alertas`, `ativo/[ticker]`
- `lib/*.ts` de dados, cotações, mercado, análise e alertas
- `lib/supabase/*`
- `components/*`
- `supabase/schema.sql`, `supabase/posicoes.sql`
- `.env.example`, `.gitignore`, `README.md`
