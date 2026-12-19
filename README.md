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

Projeto educacional. Cotações com atraso. Não é recomendação de investimento.
