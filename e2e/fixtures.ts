import { expect, test as base, type Page } from "@playwright/test";

export const TEST_TICKER = "TEST3";

function requireEnv(name: string) {
  const value = process.env[name]?.trim() ?? "";

  if (!value) {
    throw new Error(`Defina ${name} no .env.local.`);
  }

  return value;
}

export function e2eCredentials() {
  return {
    email: requireEnv("E2E_EMAIL"),
    password: requireEnv("E2E_PASSWORD"),
  };
}

export function e2eCredentials2() {
  return {
    email: requireEnv("E2E_EMAIL_2"),
    password: requireEnv("E2E_PASSWORD_2"),
  };
}

export function assertE2eEnv() {
  const missing = [
    "E2E_EMAIL",
    "E2E_PASSWORD",
    "E2E_EMAIL_2",
    "E2E_PASSWORD_2",
    "NEXT_PUBLIC_SUPABASE_URL",
    "NEXT_PUBLIC_SUPABASE_ANON_KEY",
  ].filter((name) => {
    if (name === "NEXT_PUBLIC_SUPABASE_ANON_KEY") {
      return !(
        process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY?.trim() ||
        process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY?.trim()
      );
    }

    return !process.env[name]?.trim();
  });

  if (missing.length > 0) {
    throw new Error(
      `Variáveis de e2e ausentes no .env.local: ${missing.join(", ")}.`,
    );
  }

  if (e2eCredentials().email === e2eCredentials2().email) {
    throw new Error(
      "E2E_EMAIL e E2E_EMAIL_2 precisam ser contas diferentes.",
    );
  }
}

export async function logoutIfNeeded(page: Page) {
  await page.goto("/dashboard");

  if (page.url().includes("/login")) {
    return;
  }

  await page.getByRole("button", { name: "Sair" }).click();
  await expect(page).toHaveURL(/\/login/);
}

export async function login(
  page: Page,
  email = e2eCredentials().email,
  password = e2eCredentials().password,
) {
  await logoutIfNeeded(page);
  await page.goto("/login");
  await page.getByLabel("E-mail", { exact: true }).fill(email);
  await page.getByLabel("Senha", { exact: true }).fill(password);
  await page.getByRole("button", { name: "Entrar" }).click();
}

export async function loginAsTestUser(page: Page) {
  await login(page);
  await expect(
    page,
    "Login da conta de teste falhou. Confira E2E_EMAIL, E2E_PASSWORD e se o usuário está confirmado.",
  ).toHaveURL(/\/dashboard/);
  await expect(
    page.getByRole("heading", { name: "Painel", exact: true }),
  ).toBeVisible();
}

export async function loginAsSecondUser(page: Page) {
  const { email, password } = e2eCredentials2();
  await login(page, email, password);
  await expect(
    page,
    "Login da segunda conta falhou. Confira E2E_EMAIL_2, E2E_PASSWORD_2 e se o usuário está confirmado.",
  ).toHaveURL(/\/dashboard/);
  await expect(
    page.getByRole("heading", { name: "Painel", exact: true }),
  ).toBeVisible();
}

async function clickUntilGone(page: Page, name: RegExp) {
  const buttons = page.getByRole("button", { name });

  for (let attempt = 0; attempt < 40; attempt += 1) {
    const count = await buttons.count();

    if (count === 0) {
      return;
    }

    await buttons.first().click();
    await expect(buttons).toHaveCount(count - 1);
  }

  throw new Error(`Ainda restam itens TEST3 para limpar: ${name}`);
}

async function assertTableAccess(
  page: Page,
  path: string,
  heading: string,
  missingNotice: string,
) {
  await page.goto(path);
  await expect(
    page.getByRole("heading", { name: heading, exact: true }),
    `Não foi possível abrir ${path} com a conta de teste.`,
  ).toBeVisible();
  await expect(
    page.getByText(missingNotice),
    `A tabela de ${heading} não está acessível. Rode supabase/schema.sql no SQL Editor.`,
  ).toHaveCount(0);
}

export async function assertTestUserTables(page: Page) {
  await loginAsTestUser(page);
  await assertTableAccess(
    page,
    "/historico",
    "Histórico",
    "O histórico de operações ainda não está no banco.",
  );
  await assertTableAccess(
    page,
    "/alertas",
    "Alertas",
    "Os alertas ainda não estão no banco.",
  );
  await assertTableAccess(
    page,
    "/mercado",
    "Mercado",
    "A watchlist ainda não está no banco.",
  );
  await assertTableAccess(
    page,
    "/analise",
    "Análise",
    "Os proventos ainda não estão no banco.",
  );
}

async function clearAlertas(page: Page) {
  await page.goto("/alertas");
  await expect(
    page.getByRole("heading", { name: "Alertas", exact: true }),
  ).toBeVisible();
  await clickUntilGone(page, /^Excluir alerta TEST3 /);
}

async function clearOperacoes(page: Page) {
  await page.goto("/historico");
  await expect(
    page.getByRole("heading", { name: "Histórico", exact: true }),
  ).toBeVisible();

  const test3Rows = page.getByRole("row").filter({
    has: page.getByRole("cell", { name: TEST_TICKER, exact: true }),
  });
  const vendaRows = test3Rows.filter({
    has: page.getByRole("cell", { name: /^venda$/i }),
  });

  for (let attempt = 0; attempt < 40; attempt += 1) {
    const count = await vendaRows.count();

    if (count === 0) {
      break;
    }

    await vendaRows
      .first()
      .getByRole("button", { name: /^Excluir operação TEST3 / })
      .click();
    await expect(vendaRows).toHaveCount(count - 1);
  }

  await clickUntilGone(page, /^Excluir operação TEST3 /);
}

async function clearWatchlist(page: Page) {
  await page.goto("/mercado");
  await expect(
    page.getByRole("heading", { name: "Mercado", exact: true }),
  ).toBeVisible();
  await clickUntilGone(page, /^Remover TEST3 da watchlist$/);
}

async function clearProventos(page: Page) {
  await page.goto("/analise");
  await expect(
    page.getByRole("heading", { name: "Análise", exact: true }),
  ).toBeVisible();
  await clickUntilGone(page, /^Excluir provento TEST3 /);
}

export async function resetTestAccount(page: Page) {
  await loginAsTestUser(page);
  await clearAlertas(page);
  await clearOperacoes(page);
  await clearWatchlist(page);
  await clearProventos(page);
  await page.getByRole("button", { name: "Sair" }).click();
  await expect(page).toHaveURL(/\/login/);
}

export const test = base.extend({
  page: async ({ page }, provide) => {
    await resetTestAccount(page);
    await provide(page);
    await resetTestAccount(page);
  },
});

export { expect };
