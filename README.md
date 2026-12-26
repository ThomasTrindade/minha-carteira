# Minha Carteira

Monitor da carteira de ações da B3: cadastro, login, posições e cotações com atraso.

**Site:** [https://minha-carteira-devwill1.vercel.app](https://minha-carteira-devwill1.vercel.app)

## Conta demo

- E-mail: `demo@minha-carteira.app`
- Senha: `DemoCarteira123`

A conta já tem 5 posições fictícias: PETR4, VALE3, ITUB4, WEGE3 e BBAS3.

## Prints

![Tela de login](docs/screenshots/login.png)

![Painel](docs/screenshots/painel.png)

![Carteira](docs/screenshots/carteira.png)

## Tecnologias

- Next.js
- TypeScript
- Tailwind CSS
- Supabase (Auth e Postgres com RLS)
- brapi.dev (cotações)

## Como rodar local

1. Instale as dependências:

```bash
npm install
```

2. Copie [`.env.example`](.env.example) para `.env.local` e preencha as variáveis.

3. No SQL Editor do Supabase, rode [`supabase/schema.sql`](supabase/schema.sql).

4. Suba o servidor:

```bash
npm run dev
```

Abra [http://localhost:3000](http://localhost:3000).

## Testes de ponta a ponta

Os testes Playwright usam duas contas exclusivas, diferentes da demo pública. A primeira cria e apaga só o ticker `TEST3`. A segunda só lê, no cenário de isolamento.

1. No painel do Supabase, em Authentication → Users, crie os dois usuários com **Auto Confirm User**.
2. Em `.env.local`, preencha `E2E_EMAIL`, `E2E_PASSWORD`, `E2E_EMAIL_2` e `E2E_PASSWORD_2`. Os nomes estão em [`.env.example`](.env.example), sem valor.
3. Instale o Chromium do Playwright:

```bash
npx playwright install chromium
```

4. Rode a suíte. O comando sobe `npm run dev` com `E2E_MOCK_BRAPI=1` e cotações fixas, para não chamar a brapi. Em produção (`NODE_ENV` ou `VERCEL_ENV`) o mock é ignorado.

```bash
npm run test:e2e
```

Não reaproveite um `npm run dev` já aberto: a suíte precisa do servidor com o mock. Cada teste limpa só as linhas de `TEST3` da primeira conta.

Projeto educacional. Cotações com atraso. Não é recomendação de investimento.
