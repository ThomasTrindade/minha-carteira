import {
  TEST_TICKER,
  e2eCredentials,
  expect,
  login,
  loginAsSecondUser,
  loginAsTestUser,
  test,
} from "./fixtures";

const PRECO_MEDIO = /R\$\s*32,50/;
const COTACAO_MOCK = /R\$\s*20,00/;
const IBOV_PONTOS_MOCK = /128\.450,32 pontos/;

async function registrarCompra(page: Parameters<typeof login>[0]) {
  await page.goto("/historico");
  await expect(
    page.getByRole("heading", { name: "Histórico", exact: true }),
  ).toBeVisible();
  await page.getByLabel("Ticker", { exact: true }).fill(TEST_TICKER);
  await page.getByLabel("Tipo", { exact: true }).selectOption("compra");
  await page.getByLabel("Quantidade", { exact: true }).fill("10");
  await page.getByLabel("Preço", { exact: true }).fill("32,50");
  await page.getByRole("button", { name: "Registrar operação" }).click();
  await expect(
    page.getByRole("cell", { name: TEST_TICKER, exact: true }),
  ).toBeVisible();
}

test("sanidade: o mock da brapi devolve a cotação fixa de TEST3", async ({
  page,
}) => {
  await loginAsTestUser(page);
  await registrarCompra(page);
  await page.goto("/carteira");
  await expect(
    page.getByRole("heading", { name: "Carteira", exact: true }),
  ).toBeVisible();

  const row = page.getByRole("row").filter({
    has: page.getByRole("link", { name: TEST_TICKER }),
  });
  await expect(
    row.getByRole("cell").nth(3),
    "O mock da brapi não está ativo: TEST3 deveria cotar R$ 20,00. Confira E2E_MOCK_BRAPI=1 no servidor de teste e se o processo não está em produção (NODE_ENV/VERCEL_ENV).",
  ).toHaveText(COTACAO_MOCK);

  await page.goto("/dashboard");
  await expect(
    page.getByRole("heading", { name: "Painel", exact: true }),
  ).toBeVisible();
  const faixa = page.getByRole("region", { name: "Ibovespa" });
  await expect(faixa.getByText(IBOV_PONTOS_MOCK)).toBeVisible();
  await expect(faixa.getByText("+1,25%")).toBeVisible();
  await expect(faixa.getByText("Alta")).toBeVisible();
  await expect(
    faixa.getByText("Atualizado às 17:30, atraso de até 30 min"),
  ).toBeVisible();

  await page.goto("/mercado");
  await expect(
    page.getByRole("heading", { name: "Mercado", exact: true }),
  ).toBeVisible();
  await expect(
    page.getByRole("region", { name: "Ibovespa" }).getByText(IBOV_PONTOS_MOCK),
  ).toBeVisible();
  const mercadoHoje = page.getByRole("region", { name: "Mercado hoje" });
  await expect(mercadoHoje).toBeVisible();
  await expect(
    mercadoHoje.getByRole("heading", {
      name: "Maiores altas entre as 100 mais negociadas",
      exact: true,
    }),
  ).toBeVisible();
  await expect(
    mercadoHoje.getByRole("heading", {
      name: "Maiores baixas entre as 100 mais negociadas",
      exact: true,
    }),
  ).toBeVisible();
  await expect(
    mercadoHoje.getByRole("link", { name: "ALTA1" }).first(),
  ).toBeVisible();
  await expect(mercadoHoje.getByText(/R\$\s*11,10/).first()).toBeVisible();
  await expect(mercadoHoje.getByText("+5,50%").first()).toBeVisible();
  await expect(
    mercadoHoje.getByText("Atualizado às 17:30, atraso de até 30 min"),
  ).toBeVisible();

  await page.goto("/analise");
  await expect(
    page.getByRole("heading", { name: "Análise", exact: true }),
  ).toBeVisible();
  await expect(
    page.getByRole("heading", { name: "Alocação por setor", exact: true }),
  ).toBeVisible();
  await expect(page.getByRole("img", { name: /Alocação por setor/ })).toBeVisible();
  await expect(page.getByText("Finanças")).toBeVisible();

  await page.goto(`/ativo/${TEST_TICKER}`);
  await expect(
    page.getByRole("heading", { name: TEST_TICKER, exact: true }),
  ).toBeVisible();
  await expect(
    page.getByRole("heading", { name: "Ativo vs. Ibovespa", exact: true }),
  ).toBeVisible();
  await expect(
    page.getByText("Diferença final: -2,00 p.p.", { exact: true }),
  ).toBeVisible();
  await expect(
    page.getByRole("img", { name: /Ativo vs\. Ibovespa nos últimos 3 meses/ }),
  ).toBeVisible();
});

test("login com senha errada mostra mensagem genérica", async ({ page }) => {
  const { email } = e2eCredentials();

  await login(page, email, "senha-errada-e2e");
  await expect(
    page.getByRole("alert").filter({ hasText: "E-mail ou senha inválidos." }),
  ).toHaveText("E-mail ou senha inválidos.");
  await expect(page).toHaveURL(/\/login/);
});

test("rota protegida sem sessão redireciona para /login", async ({ page }) => {
  await page.goto("/dashboard");
  await expect(page).toHaveURL(/\/login/);
  await expect(
    page.getByRole("heading", { name: "Entrar na carteira", exact: true }),
  ).toBeVisible();
});

test("login correto e logout", async ({ page }) => {
  await loginAsTestUser(page);
  await page.getByRole("button", { name: "Sair" }).click();
  await expect(page).toHaveURL(/\/login/);
  await expect(
    page.getByRole("heading", { name: "Entrar na carteira", exact: true }),
  ).toBeVisible();
});

test("painel e análise mostram os gráficos novos depois da compra", async ({
  page,
}) => {
  await loginAsTestUser(page);
  await registrarCompra(page);

  await page.goto("/dashboard");
  await expect(
    page.getByRole("heading", { name: "Painel", exact: true }),
  ).toBeVisible();
  await expect(
    page.getByRole("img", { name: /Mapa de calor da carteira/ }),
  ).toBeVisible();
  await expect(page.getByRole("button", { name: "Resultado" })).toBeVisible();
  await expect(page.getByRole("heading", { name: "Resultado", exact: true })).toBeVisible();
  await page.getByRole("button", { name: "Variação do dia" }).click();
  await expect(
    page.getByRole("img", { name: /cor pela variação do dia/ }),
  ).toBeVisible();
  await expect(
    page.getByRole("heading", { name: "Variação do dia", exact: true }),
  ).toBeVisible();

  await page.goto("/analise");
  await expect(
    page.getByRole("heading", { name: "Análise", exact: true }),
  ).toBeVisible();
  await expect(
    page.getByRole("heading", { name: "Mapa de calor", exact: true }),
  ).toBeVisible();
  await expect(
    page.getByRole("heading", { name: "Resultado por ativo", exact: true }),
  ).toBeVisible();
  await expect(
    page.getByRole("heading", { name: "Proventos por mês", exact: true }),
  ).toBeVisible();
  await expect(page.getByText("Sem proventos lançados")).toBeVisible();
});

test("registrar uma compra mostra posição e preço médio corretos", async ({
  page,
}) => {
  await loginAsTestUser(page);
  await registrarCompra(page);
  await page.goto("/carteira");
  await expect(
    page.getByRole("heading", { name: "Carteira", exact: true }),
  ).toBeVisible();

  const row = page.getByRole("row").filter({
    has: page.getByRole("link", { name: TEST_TICKER }),
  });
  await expect(row.getByRole("cell").nth(1)).toHaveText("10");
  await expect(row.getByRole("cell").nth(2)).toHaveText(PRECO_MEDIO);
});

test("vender mais do que o saldo é recusado com mensagem amigável", async ({
  page,
}) => {
  await loginAsTestUser(page);
  await registrarCompra(page);

  await page.getByLabel("Ticker", { exact: true }).fill(TEST_TICKER);
  await page.getByLabel("Tipo", { exact: true }).selectOption("venda");
  await page.getByLabel("Quantidade", { exact: true }).fill("11");
  await page.getByLabel("Preço", { exact: true }).fill("32,50");
  await page.getByRole("button", { name: "Registrar operação" }).click();

  await expect(
    page.getByRole("alert").filter({
      hasText:
        "Nessa data, a venda é maior que a quantidade disponível desse ticker.",
    }),
  ).toHaveText(
    "Nessa data, a venda é maior que a quantidade disponível desse ticker.",
  );
  await expect(page.getByRole("cell", { name: /^venda$/i })).toHaveCount(0);
});

test("criar e pausar um alerta", async ({ page }) => {
  await loginAsTestUser(page);
  await registrarCompra(page);

  await page.goto("/alertas");
  await expect(
    page.getByRole("heading", { name: "Alertas", exact: true }),
  ).toBeVisible();
  await page.getByLabel("Ticker", { exact: true }).selectOption(TEST_TICKER);
  await page.getByLabel("Condição", { exact: true }).selectOption("acima");
  await page.getByLabel("Preço alvo", { exact: true }).fill("100");
  await page.getByRole("button", { name: "Criar alerta" }).click();

  const row = page.getByRole("row").filter({ hasText: TEST_TICKER });
  await expect(row.getByText("Vigiando")).toBeVisible();
  await row.getByRole("button", { name: /^Pausar alerta TEST3 / }).click();
  await expect(row.getByText("Pausado")).toBeVisible();
});

test("a segunda conta só lê e não vê o TEST3 da conta de teste", async ({
  page,
}) => {
  await loginAsTestUser(page);
  await registrarCompra(page);
  await page.getByRole("button", { name: "Sair" }).click();
  await expect(page).toHaveURL(/\/login/);

  await loginAsSecondUser(page);
  await page.goto("/carteira");
  await expect(
    page.getByRole("heading", { name: "Carteira", exact: true }),
  ).toBeVisible();
  await expect(page.getByRole("link", { name: TEST_TICKER })).toHaveCount(0);
  await page.goto("/historico");
  await expect(
    page.getByRole("heading", { name: "Histórico", exact: true }),
  ).toBeVisible();
  await expect(
    page.getByRole("cell", { name: TEST_TICKER, exact: true }),
  ).toHaveCount(0);
});
