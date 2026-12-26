import { defineConfig, devices } from "@playwright/test";
import path from "node:path";

try {
  process.loadEnvFile(path.join(__dirname, ".env.local"));
} catch {
  // Sem .env.local os testes falham depois, com a mensagem das credenciais.
}

const baseURL = "http://localhost:3000";

export default defineConfig({
  testDir: "./e2e",
  fullyParallel: false,
  workers: 1,
  timeout: 120_000,
  expect: { timeout: 15_000 },
  reporter: "list",
  globalSetup: "./e2e/global-setup.ts",
  use: {
    baseURL,
    trace: "on-first-retry",
  },
  projects: [
    {
      name: "chromium",
      use: { ...devices["Desktop Chrome"] },
    },
  ],
  webServer: {
    command: "npm run dev",
    url: baseURL,
    reuseExistingServer: false,
    timeout: 120_000,
    env: {
      ...process.env,
      E2E_BLOCK_BRAPI: "1",
      E2E_MOCK_BRAPI: "1",
    },
  },
});
