import { chromium, type FullConfig } from "@playwright/test";
import path from "node:path";
import {
  assertE2eEnv,
  assertTestUserTables,
  loginAsSecondUser,
  logoutIfNeeded,
  resetTestAccount,
} from "./fixtures";

async function globalSetup(config: FullConfig) {
  try {
    process.loadEnvFile(path.join(__dirname, "..", ".env.local"));
  } catch {
    throw new Error(
      "Arquivo .env.local ausente. Defina E2E_EMAIL, E2E_PASSWORD, E2E_EMAIL_2 e E2E_PASSWORD_2.",
    );
  }

  try {
    assertE2eEnv();
  } catch (error) {
    const message = error instanceof Error ? error.message : "variáveis inválidas";
    throw new Error(`globalSetup: ${message}`);
  }

  const baseURL = config.projects[0]?.use.baseURL ?? "http://localhost:3000";
  const browser = await chromium.launch();
  const page = await browser.newPage({ baseURL });

  try {
    await assertTestUserTables(page);
    await logoutIfNeeded(page);
    await loginAsSecondUser(page);
    await logoutIfNeeded(page);
    await resetTestAccount(page);
  } catch (error) {
    const message = error instanceof Error ? error.message : "falha desconhecida";
    throw new Error(`globalSetup: ${message}`);
  } finally {
    await browser.close();
  }
}

export default globalSetup;
