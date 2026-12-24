# PRD — Auditoria técnica da arquitetura atual

**Projeto:** Minha Carteira  
**Data da auditoria:** 23 de dezembro de 2026  
**Escopo:** arquitetura, rotas, PostgreSQL, autenticação, APIs, validação, secrets, dependências, organização e testes  
**Restrições da auditoria:** nenhum arquivo de aplicação foi alterado durante a análise; migrations não foram executadas; o banco não foi alterado; dependências não foram instaladas.

Este documento registra o estado do projeto **antes** de novas implementações. Serve como linha de base para priorizar correções.
 

---

## 1. Resumo executivo

O projeto está em um estado razoável para um app educacional pequeno: autenticação no servidor, RLS bem desenhado no SQL e Next.js já no patch de segurança atual.

Os riscos principais estão em:

1. schema do banco não versionado e RLS do Postgres hospedado não conferido nesta auditoria;
2. ausência de testes;
3. ausência de limite de tentativas em login, cadastro e Server Actions;
4. política de senha fraca;
5. credenciais de demonstração publicadas no README.

Não foi encontrada falha crítica explorável só pelo código, **desde que** o RLS descrito em `supabase/schema.sql` esteja realmente ativo no banco. A maior incerteza da auditoria é exatamente essa.

A URL pública citada no README (`https://minha-carteira-devwill1.vercel.app`) redirecionou para login da Vercel no momento da análise, então headers de produção não puderam ser inspecionados.

---

## 2. Contexto do produto

**Minha Carteira** é um monitor da carteira de ações da B3. O fluxo atual cobre:

- cadastro e login;
- listagem de posições;
- inclusão e exclusão de posições;
- cotações com atraso via brapi.dev;
- painel com valor investido, valor atual e lucro/prejuízo.

Stack declarada:

- Framework: Next.js
- Linguagem: TypeScript
- Banco: PostgreSQL (via Supabase)
- Frontend e backend na mesma aplicação

---

## 3. Arquitetura atual

### 3.1 Visão geral

A aplicação é um monólito Next.js 16.5.3 com App Router, React 19.3.1, TypeScript em modo `strict` e Tailwind CSS 4.

Não existe backend separado. Páginas, Server Components, Server Actions e um Route Handler vivem no mesmo processo.

Não há pasta `src/`. A organização encontrada é:

| Caminho | Responsabilidade |
|---|---|
| `app/` | Rotas, layouts, formulários e Server Actions |
| `app/(app)/` | Área autenticada (`/dashboard` e `/carteira`) |
| `lib/` | Acesso a dados, cotações, cálculos e clientes Supabase |
| `components/` | UI compartilhada |
| `supabase/` | SQL manual, sem pasta de migrations |
| `proxy.ts` | Renovação de sessão e redirecionamentos |
| `public/` | Arquivos estáticos, incluindo SVGs padrão do scaffold |
| `.env.example` | Nomes das variáveis de ambiente, sem valores |

### 3.2 Fluxo de uma tela autenticada

1. O `proxy` lê o cookie de sessão e redireciona rotas protegidas quando não há claims.
2. O layout autenticado e as páginas chamam `requireUser()`.
3. `lib/positions.ts` busca as posições do usuário no Supabase.
4. `lib/quotes.ts` consulta a brapi.dev no servidor.
5. `lib/portfolio.ts` calcula valor investido, valor atual, resultado e rentabilidade.
6. A UI renderiza painel ou tabela da carteira.

### 3.3 Decisões de arquitetura observadas

- Mutações usam Server Actions, não uma API REST própria.
- O banco é acessado pelo cliente Supabase (PostgREST + Auth), não por driver PostgreSQL direto.
- Autorização de dados depende de RLS no Postgres, com checagens extras na aplicação.
- Cotações e leitura de posições ficam em módulos `server-only`.
- Cache Components e Partial Prefetching estão ligados em `next.config.ts`.

### 3.4 Pontos positivos da base

- TypeScript em modo `strict`.
- Token da brapi só no servidor (`BRAPI_TOKEN`, sem prefixo `NEXT_PUBLIC_`).
- `lib/positions.ts` e `lib/quotes.ts` marcados com `server-only`.
- Server Actions de carteira revalidam autenticação por conta própria.
- Consultas de posição filtram `user_id` além do RLS.
- Login devolve mensagem genérica (`E-mail ou senha inválidos.`).
- Redirect de confirmação de e-mail restringe `next` ao mesmo host.
- `.env.local` está no `.gitignore` e não está versionado.

---

## 4. Rotas e endpoints

Não existe `app/api`. A superfície HTTP atual é pequena.

### 4.1 Páginas e Route Handler

| Rota | Tipo | Auth | Função |
|---|---|---|---|
| `/` | Page | Pública | Redireciona para `/login` |
| `/login` | Page | Pública | Formulário de entrada |
| `/cadastro` | Page | Pública | Formulário de cadastro |
| `/dashboard` | Page | Protegida | Resumo da carteira |
| `/carteira` | Page | Protegida | Lista, inclusão e exclusão de posições |
| `/auth/confirm` | Route Handler GET | Pública | Confirma e-mail via `token_hash` |

### 4.2 Server Actions

Server Actions do Next.js são invocáveis por POST direto, não só pela UI. Por isso cada action precisa da própria autenticação e autorização.

| Action | Arquivo | Auth exigida | Função |
|---|---|---|---|
| `login` | `app/auth/actions.ts` | Pública | Entra com e-mail e senha |
| `signup` | `app/auth/actions.ts` | Pública | Cria conta |
| `logout` | `app/auth/actions.ts` | Sessão atual | Encerra sessão |
| `addPosition` | `app/(app)/carteira/actions.ts` | `requireUser()` | Insere posição |
| `deletePosition` | `app/(app)/carteira/actions.ts` | `requireUser()` | Remove posição do usuário |

### 4.3 O que não existe hoje

- edição de posição;
- recuperação de senha;
- endpoint próprio de cotações;
- health check;
- API REST de carteira;
- painel administrativo.

### 4.4 Proteção de rotas no proxy

`proxy.ts` chama `updateSession()` em praticamente todas as rotas, exceto estáticos.

Regras atuais:

- sem usuário em `/dashboard` ou `/carteira` → redireciona para `/login`;
- com usuário em `/login` ou `/cadastro` → redireciona para `/dashboard`;
- `/` não é tratada como protegida; a própria página redireciona para `/login`.

O proxy é uma checagem otimista. A documentação do Next.js 16 deixa claro que Proxy/middleware **não** deve ser a única fronteira de autorização. Neste projeto, páginas, layout e actions também chamam `requireUser()`, o que está correto.

---

## 5. Conexão com PostgreSQL

### 5.1 Como a aplicação fala com o banco

A aplicação **não abre conexão direta** com o PostgreSQL. Não há `pg`, Prisma, Drizzle nem `DATABASE_URL`.

Caminho real:

```text
Next.js
  → @supabase/ssr + @supabase/supabase-js
    → HTTPS (Auth + PostgREST do Supabase)
      → PostgreSQL
```

Clientes encontrados:

| Arquivo | Uso |
|---|---|
| `lib/supabase/server.ts` | Server Components, Server Actions e Route Handler, com cookies |
| `lib/supabase/proxy.ts` | Renovação de sessão no proxy |
| `lib/supabase/client.ts` | Cliente de browser; **hoje sem uso** |
| `lib/supabase/env.ts` | Lê URL e chave pública do Supabase |
| `lib/supabase/auth.ts` | `getAuthClaims()` e `requireUser()` |

A chave usada é a pública do Supabase (`NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY` ou fallback `NEXT_PUBLIC_SUPABASE_ANON_KEY`). Isolamento entre usuários depende de **RLS**. Não há `service_role` no código da aplicação.

### 5.2 Schema versionado no repositório

O único modelo de dados da aplicação é `public.posicoes`, descrito em `supabase/schema.sql` e repetido em `supabase/posicoes.sql`.

Campos:

- `id` UUID, default `gen_random_uuid()`
- `user_id` UUID, default `auth.uid()`, FK para `auth.users` com `ON DELETE CASCADE`
- `ticker` com check `^[A-Z]{4}[0-9]{1,2}$`
- `quantidade` numeric, check `> 0`
- `preco_medio` numeric, check `> 0`
- `created_at` timestamptz
- unique `(user_id, ticker)`
- índice em `user_id`

### 5.3 RLS descrito no SQL

O SQL do repositório:

- liga RLS em `public.posicoes`;
- revoga acesso de `anon` e `authenticated`;
- concede SELECT, INSERT, UPDATE e DELETE só para `authenticated`;
- restringe SELECT, UPDATE e DELETE a `(select auth.uid()) = user_id`;
- restringe INSERT com `WITH CHECK ((select auth.uid()) = user_id)`;
- no UPDATE, usa `USING` e `WITH CHECK`, o que impede reatribuir a linha a outro usuário.

Esse desenho está alinhado com o modelo “cada usuário só vê a própria carteira”.

### 5.4 Limitação importante desta auditoria

O banco hospedado **não foi inspecionado**. O README pede para colar o SQL no SQL Editor. Não há histórico de migration no repositório.

Se o SQL não tiver sido aplicado, ou tiver sido aplicado pela metade, o RLS descrito neste PRD **não vale** no ambiente real. Nesse cenário, a chave pública do Supabase combinada com a Data API poderia expor ou permitir alteração indevida de `posicoes`.

Há dois arquivos SQL idênticos. Se um for editado e o outro não, o ambiente pode divergir da documentação.

---

## 6. Autenticação, sessões e permissões

### 6.1 Provedor

Autenticação por e-mail e senha no **Supabase Auth**.

Cadastro:

- exige e-mail e senha;
- senha mínima de 6 caracteres;
- se o Supabase não devolver sessão, a UI pede confirmação de e-mail;
- se houver sessão, redireciona para `/dashboard`.

Login:

- exige e-mail e senha;
- em falha, devolve mensagem genérica.

Logout:

- chama `signOut()`;
- revalida o layout;
- redireciona para `/login`.

Confirmação de e-mail:

- `GET /auth/confirm` lê `token_hash`, `type` e `next`;
- valida o OTP no Supabase;
- redireciona para `next` somente se o destino for do mesmo host.

### 6.2 Sessão

- Cookie gerenciado por `@supabase/ssr`.
- O proxy chama `supabase.auth.getClaims()`.
- Páginas e actions chamam `requireUser()`, também via `getClaims()`.
- Com Cache Components, `getAuthClaims()` espera `io()` antes de validar o JWT, para a leitura de relógio não entrar no shell estático.

Padrão de cookies da biblioteca `@supabase/ssr`:

- `path: "/"`
- `sameSite: "lax"`
- `httpOnly: false`
- `maxAge` de 400 dias

`httpOnly: false` existe para o cliente de browser conseguir ler a sessão. Neste app, `lib/supabase/client.ts` não é usado, mas o cookie continua legível por JavaScript.

### 6.3 Camadas de proteção

1. Proxy bloqueia `/dashboard` e `/carteira` sem claims.
2. Layout autenticado chama `requireUser()`.
3. `getUserPositions()`, `addPosition()` e `deletePosition()` chamam `requireUser()`.
4. RLS no banco restringe linhas por `user_id`.
5. Delete ainda filtra `id` e `user_id` na query.

Esse é o desenho certo: o proxy só antecipa o redirect; a autorização real fica perto dos dados.

### 6.4 Modelo de permissão

Há um único papel: usuário autenticado dono das próprias posições.

Não há:

- admin;
- compartilhamento de carteira;
- papéis diferentes;
- MFA;
- recuperação de senha.

### 6.5 Lacunas de sessão

- `getClaims()` valida o JWT, mas não consulta o Auth a cada request. Sessão revogada pode continuar válida até o token expirar.
- Confirmação de e-mail depende da configuração do projeto Supabase, não só do código.
- Não há fluxo de “esqueci minha senha”.

---

## 7. Problemas encontrados, vulnerabilidades e criticidade

Escala usada:

- **Crítico:** exploração imediata com impacto alto e evidência direta.
- **Alto:** risco relevante de segurança, dados ou de evoluir o sistema às cegas.
- **Médio:** falha real, com impacto limitado ou dependente de outra condição.
- **Baixo:** higiene, manutenção ou risco residual.

Nenhum item foi classificado como Crítico **com base apenas no código**, porque o RLS do SQL está bem escrito. A1 permanece Alto porque o banco real não foi conferido.

### 7.1 Alto

#### A1. RLS do banco hospedado não verificado e schema sem migration

**Onde:** `supabase/schema.sql`, `supabase/posicoes.sql`, README.

**Explicação:** o repositório descreve um RLS correto, mas a aplicação depende de SQL colado à mão no projeto Supabase. Sem inspecionar policies, grants e advisors do banco real, não dá para garantir que `anon` está bloqueado e que cada policy existe.

**Impacto:** se o RLS não estiver ativo, a Data API do Supabase pode expor ou permitir alteração de posições de outros usuários, porque o frontend usa a chave pública.

**Recomendação:** conferir o projeto hospedado (policies, grants, RLS ligado) e passar a versionar o schema com migrations. Esta auditoria não executou essa conferência e não alterou o banco.

#### A2. Sem limite de tentativas em login, cadastro e Server Actions

**Onde:** `app/auth/actions.ts`, `app/(app)/carteira/actions.ts`.

**Explicação:** `login`, `signup`, `addPosition` e `deletePosition` aceitam POST sem throttling na aplicação. O Supabase tem alguns limites próprios, mas a aplicação não implementa proteção adicional.

**Impacto:** tentativa de senha em massa; abuso de cadastro; com uma conta válida, muitas cargas de carteira e cotações, consumindo cota da brapi e tempo de função.

**Recomendação:** rate limit por IP e por e-mail no login/cadastro; limite de posições por usuário; limite de chamadas à brapi; captcha se o cadastro continuar público.

#### A3. Senha mínima de 6 caracteres

**Onde:** `app/auth/actions.ts`, `app/cadastro/signup-form.tsx`.

**Explicação:** o cadastro aceita qualquer senha com 6 caracteres, sem complexidade e sem bloqueio de senhas comuns.

**Impacto:** combinado com A2, contas ficam fáceis de adivinhar.

**Recomendação:** mínimo de 10 a 12 caracteres, bloqueio de senhas comuns e fluxo de recuperação de senha.

#### A4. Credenciais de demonstração no README

**Onde:** `README.md`.

**Explicação:** o README publica e-mail e senha da conta demo.

**Impacto:** se o deploy ficar público, qualquer pessoa entra nessa conta. O RLS deve impedir ver carteiras alheias, mas a conta demo pode ser abusada e a cota da brapi pode ser consumida. Também há risco se alguém gravar dado real nessa conta.

**Recomendação:** senha forte só em ambiente de demo, ou conta demo somente leitura. Não reutilizar essa senha em contas reais. Rotacionar a senha se o site estiver ou ficar público.

#### A5. Cobertura de testes igual a zero

**Onde:** repositório inteiro.

**Explicação:** não há teste unitário, de integração nem e2e. Não há script `test` no `package.json`.

**Impacto:** regressão de auth, RLS, validação de ticker ou fallback de cotação passa despercebida. Novas implementações ficam sem rede de segurança.

**Recomendação:** ver seção 12.

### 7.2 Médio

#### M1. Cadastro devolve `error.message` do Supabase

**Onde:** `app/auth/actions.ts`, função `signup`.

**Explicação:** o login usa texto genérico. O cadastro devolve a mensagem original do provedor.

**Impacto:** a mensagem pode revelar se o e-mail já existe (enumeração de usuário) ou detalhes internos do Auth.

**Recomendação:** mensagens genéricas no cadastro; logar o detalhe só no servidor.

#### M2. Sem headers de segurança na aplicação

**Onde:** `next.config.ts`.

**Explicação:** não há CSP, `X-Frame-Options`/`frame-ancestors`, `Referrer-Policy` nem `Permissions-Policy` configurados na aplicação. Headers de produção não foram inspecionados porque o deploy pediu login da Vercel.

**Impacto:** a aplicação fica mais exposta a clickjacking e a XSS futuro. Como o cookie de sessão é legível por JavaScript (`httpOnly: false`), um XSS teria impacto maior. Hoje não há `dangerouslySetInnerHTML`.

**Recomendação:** definir headers no Next.js ou na Vercel; CSP restritiva.

#### M3. Superfície PostgREST além da UI

**Onde:** modelo Supabase + chave pública.

**Explicação:** quem tiver a chave pública e um JWT válido pode chamar `/rest/v1/posicoes` direto, sem passar pela UI. A UI não oferece UPDATE, mas o grant SQL permite UPDATE das próprias linhas.

**Impacto:** com o RLS do SQL, o usuário só vê e altera os próprios dados. Sem esse RLS, vira vazamento entre usuários. Também permite gravar valores que a UI até valida, se a chamada for feita direto na API.

**Recomendação:** manter RLS; considerar grant só do que a UI usa; nunca usar `service_role` no frontend; manter checks no banco.

#### M4. Números financeiros em `Number` e sem teto

**Onde:** `app/(app)/carteira/actions.ts`, `lib/portfolio.ts`, `supabase/schema.sql`.

**Explicação:** quantidade e preço médio são `numeric` no banco, sem precisão declarada, e `number` no JavaScript. A validação exige valor positivo, mas não define máximo.

**Impacto:** valores enormes ou com muitas casas decimais podem perder precisão e distorcer o painel.

**Recomendação:** `numeric(18,6)` ou equivalente, teto na validação e, se a precisão importar, decimal no cálculo.

#### M5. Cotações sequenciais, sem teto de tickers

**Onde:** `lib/quotes.ts`, `lib/positions.ts`.

**Explicação:** cada ticker gera um request à brapi, em fila, com timeout de 8 segundos. A fila em memória não vale entre instâncias serverless. Não há limite de posições por usuário.

**Impacto:** muitas posições alongam o request, podem estourar timeout e aumentam custo/cota da API externa.

**Recomendação:** busca em lote na API da brapi, limite de posições por usuário e cache compartilhado.

#### M6. Exclusão silenciosa

**Onde:** `app/(app)/carteira/actions.ts`, `delete-position-button.tsx`.

**Explicação:** `deletePosition` ignora erro do banco e UUID inválido. A UI não pede confirmação.

**Impacto:** o usuário pode achar que removeu a posição quando a operação falhou; exclusão acidental é fácil.

**Recomendação:** devolver erro para a UI e confirmar a exclusão.

#### M7. Sem tratamento global de erro

**Onde:** `app/`.

**Explicação:** não há `error.tsx`, `not-found.tsx` nem `global-error.tsx`. Falha ao carregar posições vira exceção genérica (`Não foi possível carregar as posições.`).

**Impacto:** experiência ruim e pouca previsibilidade quando o banco ou a sessão falham.

**Recomendação:** boundaries com mensagem estável e log no servidor.

#### M8. Validação de e-mail só no HTML

**Onde:** `app/auth/actions.ts`, formulários de login e cadastro.

**Explicação:** as Server Actions só exigem campos não vazios. O `type="email"` do formulário não protege a action, que pode ser chamada direto.

**Impacto:** entradas inválidas chegam ao Supabase; mensagens e comportamento ficam menos previsíveis.

**Recomendação:** validar formato e tamanho do e-mail no servidor.

#### M9. Confirmação de e-mail com `type` sem allowlist

**Onde:** `app/auth/confirm/route.ts`.

**Explicação:** o handler faz cast de `type` para `EmailOtpType`. O redirect `next` está bem restrito ao mesmo host, o que evita open redirect óbvio.

**Impacto:** tipos inesperados tendem a falhar no `verifyOtp`, mas a allowlist deixa o contrato explícito e reduz superfície.

**Recomendação:** aceitar só os tipos esperados (`signup`, `email`, `recovery` e outros realmente usados).

### 7.3 Baixo

| ID | Problema | Explicação | Recomendação |
|---|---|---|---|
| B1 | `lib/supabase/client.ts` sem uso | Cliente de browser existe, mas nenhum arquivo o importa. | Remover ou passar a usar de forma consciente, sabendo que o browser falaria direto com o Supabase. |
| B2 | `.env.example` e `.env.local` divergem no nome da chave | O exemplo pede `NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY`; o ambiente local usa `NEXT_PUBLIC_SUPABASE_ANON_KEY`. O código aceita os dois. | Alinhar exemplo, README e ambiente. |
| B3 | `server-only` não declarado | `lib/positions.ts` e `lib/quotes.ts` importam `server-only`. O pacote não está no `package.json`; o Next resolve pelo compilado interno. | Declarar a dependência de forma explícita. |
| B4 | SQL duplicado | `schema.sql` e `posicoes.sql` estão idênticos. | Manter uma única fonte de verdade. |
| B5 | Sem CI e sem `engines` | Não há pipeline. `supabase-js` pede Node >= 22; `@types/node` está em `^20`. | CI com lint/typecheck/testes e versão de Node explícita. |
| B6 | `/` sempre vai para `/login` | Usuário logado só chega ao painel no segundo redirect, porque o proxy manda `/login` para `/dashboard`. | Redirecionar `/` conforme a sessão. |
| B7 | SVGs padrão em `public/` | `file.svg`, `globe.svg`, `next.svg`, `vercel.svg`, `window.svg` parecem resto do scaffold. | Remover o que não for usado. |
| B8 | Sem tipos gerados do banco | Queries usam strings e casts manuais (`PositionRow`). | Gerar tipos do schema Supabase. |
| B9 | Dependências com `^` | Fora Next/React, o `package.json` usa intervalos. O lockfile reduz o risco atual. | Pinar versões de runtime e atualizar com intenção. |

---

## 8. Validação e tratamento de erros

### 8.1 O que já está bem feito

- Ticker é normalizado para maiúsculas e validado com o mesmo padrão do banco (`PETR4`, `BOVA11`).
- Quantidade e preço médio precisam ser números positivos; notação científica é rejeitada.
- Vírgula decimal é aceita (`32,50`).
- UUID da exclusão é validado.
- Unique de ticker vira mensagem amigável quando o Postgres devolve `23505`.
- Falha da brapi não derruba a carteira: o ativo aparece como “Sem cotação”.
- Insert não envia `user_id` pelo cliente; o banco usa `auth.uid()`.

### 8.2 O que falta

- Não há schema de validação compartilhado (Zod ou similar).
- Não há teto de quantidade e preço.
- Não há validação de e-mail no servidor.
- Cadastro vaza mensagem do provedor.
- Delete não informa falha.
- Não há boundary de erro.
- Logs de cotação registram ticker e falha; nesta auditoria não foi visto token sendo logado.

---

## 9. Credenciais e informações sensíveis

### 9.1 O que foi verificado

- `.env.local` está no `.gitignore` e **não** está no Git.
- Só `.env.example` está versionado, sem valores.
- Não há `service_role` no código.
- `BRAPI_TOKEN` fica no servidor.
- A chave Supabase pública no browser é esperada nesse modelo, **desde que** o RLS esteja ativo.
- Arquivos `.env.local` e `.env` não aparecem no histórico Git como arquivos commitados.
- Variáveis locais presentes, só pelos nomes: URL do Supabase, anon key e token da brapi. Os valores não foram copiados para este documento.

### 9.2 Riscos residuais

- README expõe a senha da conta demo (A4).
- Se a anon/publishable key for usada sem RLS efetivo, o isolamento entre usuários cai (A1).
- Cookie de sessão legível por JavaScript aumenta o impacto de XSS (M2).

### 9.3 O que esta auditoria deliberadamente não fez

- Não leu nem publicou valores de `.env.local`.
- Não vasculhou o histórico Git em busca de strings secretas, para não expor credencial.
- Não acessou o painel do Supabase nem o banco.

---

## 10. Dependências e segurança de supply chain

`npm audit` local, somente leitura: **0 vulnerabilidades**.

Versões travadas no lockfile no momento da auditoria:

| Pacote | Versão |
|---|---|
| `next` | 16.5.3 |
| `react` / `react-dom` | 19.3.1 |
| `@supabase/ssr` | 0.12.7 |
| `@supabase/supabase-js` | 2.120.1 |
| `tailwindcss` | 4.3.3 |
| `eslint-config-next` | 16.5.3 |

`next@16.5.3` inclui o security release de 15/12/2026. Advisories recentes que afetavam até 16.5.1 não se aplicam a esta versão.

O risco atual de dependência é baixo. O risco futuro está no `^` de pacotes Supabase e no CLI `supabase` como devDependency sem pinagem rígida no `package.json`. Nada foi atualizado nesta auditoria.

---

## 11. Organização e manutenção do código

A base é pequena e legível. A separação `app` / `lib` / `components` funciona para o tamanho atual.

Pontos de atrito:

- schema fora do fluxo de migration;
- dois SQLs iguais;
- cliente browser morto;
- flags `cacheComponents` e `partialPrefetching` exigem cuidado com auth; o código já trata `io()` em `getClaims()`;
- `requireUser()` se repete em layout, páginas e actions. Isso é aceitável agora, mas um módulo único de acesso a dados reduz esquecimento quando surgirem novas rotas;
- não há tipos gerados do banco;
- não há CI.

Não há mistura grave de responsabilidades. O maior risco de manutenção é evoluir auth e banco sem testes e sem schema versionado.

---

## 12. Cobertura de testes

Cobertura atual: **nenhum teste**.

Não há:

- `*.test.*` / `*.spec.*`;
- Vitest, Jest ou Playwright;
- script `test`;
- CI.

Mínimo recomendado antes de novas features:

1. unitário de `lib/portfolio.ts` (arredondamento, rentabilidade, posição sem cotação);
2. unitário da validação de ticker, quantidade e preço médio;
3. Server Actions de carteira com sessão ausente, UUID inválido e ticker duplicado;
4. proxy: anônimo em `/carteira` vai para `/login`; logado em `/login` vai para `/dashboard`;
5. contrato de RLS: usuário A não lê nem apaga posição do usuário B;
6. fallback de cotação quando a brapi falha ou o token está ausente.

---

## 13. Plano de melhorias priorizado

### 13.1 Antes de qualquer feature nova

1. Conferir no Supabase se RLS, grants e policies de `posicoes` estão iguais ao SQL. Esta auditoria não alterou o banco; essa conferência é o próximo passo operacional.
2. Trocar aplicação manual de SQL por migrations versionadas e uma única fonte de schema.
3. Rate limit em login/cadastro e teto de posições por usuário.
4. Endurecer senha e criar recuperação de senha.
5. Tirar ou rotacionar a senha demo do README se o deploy for ou ficar público.
6. Criar a primeira suíte de testes de auth, actions e RLS.

### 13.2 Em seguida

7. Mensagens genéricas no cadastro e validação de e-mail no servidor.
8. Headers de segurança e CSP.
9. Tipos `numeric` com precisão, tetos e confirmação/erro na exclusão.
10. Busca de cotações em lote, com limite e cache.
11. `error.tsx` e allowlist em `/auth/confirm`.

### 13.3 Base de manutenção

12. CI com lint, typecheck e testes.
13. Remover código morto, alinhar `.env.example` com o ambiente real, declarar `server-only`, pinar dependências.
14. Gerar tipos do banco e um módulo único de acesso a `posicoes`.
15. Revisar cookie/sessão: necessidade real de `httpOnly: false` e tempo de vida.

---

## 14. Conclusão

A arquitetura atual é um BFF simples: Next.js no meio, Supabase Auth + PostgREST no fundo, RLS como fronteira real de dados.

O código da aplicação já evita erros comuns:

- `service_role` no cliente;
- Server Action de carteira sem autenticação;
- filtro de dono só no frontend.

O que impede tratar o projeto como pronto para crescer é operacional:

- schema não versionado;
- RLS do banco não conferido nesta auditoria;
- zero testes;
- auth sem throttling;
- senha fraca.

A recomendação é começar por esses pontos antes de novas implementações.

---

## 15. Inventário rápido dos arquivos analisados

- `package.json`, `package-lock.json`, `next.config.ts`, `tsconfig.json`, `eslint.config.mjs`
- `proxy.ts`
- `app/layout.tsx`, `app/page.tsx`, `app/globals.css`
- `app/login/*`, `app/cadastro/*`, `app/auth/actions.ts`, `app/auth/confirm/route.ts`
- `app/(app)/layout.tsx`, `app/(app)/dashboard/page.tsx`, `app/(app)/carteira/*`
- `lib/positions.ts`, `lib/portfolio.ts`, `lib/quotes.ts`
- `lib/supabase/auth.ts`, `client.ts`, `env.ts`, `proxy.ts`, `server.ts`
- `components/*`
- `supabase/schema.sql`, `supabase/posicoes.sql`
- `.env.example`, `.gitignore`, `README.md`
