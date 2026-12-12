// Testes de caos na versão web (Playwright): cliques repetidos, navegação rápida e modo offline.
//
// Rodar (com o servidor web do Expo na porta 8081; se não estiver rodando, o Playwright sobe um):
//   npx.cmd playwright test                      -> só as páginas públicas (sem login)
// Dentro do app (precisa de login; no PowerShell, antes:  $env:E2E_LOGADO = '1'):
//   npx.cmd playwright test --project=login      -> abre o Chrome para VOCÊ entrar na conta de testes
//                                                   (o login fica salvo em e2e/.auth, fora do Git)
//   npx.cmd playwright test --project=logado     -> caos dentro do app, com o login salvo
//
// Usa o Google Chrome já instalado (channel "chrome"): não baixa navegador.
// Variáveis opcionais: E2E_BASE_URL (padrão http://localhost:8081) e E2E_SLUG (link da conta de testes).
import { defineConfig, devices } from '@playwright/test';

const baseURL = process.env.E2E_BASE_URL ?? 'http://localhost:8081';
export const AUTH_FILE = 'e2e/.auth/qa.json';

export default defineConfig({
  testDir: './e2e',
  timeout: 60_000,
  expect: { timeout: 15_000 },
  fullyParallel: false,
  workers: 1, // um navegador por vez: o servidor de desenvolvimento é um só
  retries: 0,
  reporter: [['list'], ['html', { open: 'never' }]],
  use: {
    baseURL,
    channel: 'chrome',
    trace: 'retain-on-failure',
    screenshot: 'only-on-failure',
    locale: 'pt-BR',
    timezoneId: 'America/Sao_Paulo',
  },
  webServer: process.env.E2E_BASE_URL
    ? undefined
    : {
        command: 'npx expo start --web --port 8081',
        url: baseURL,
        reuseExistingServer: true,
        timeout: 180_000,
      },
  projects: [
    { name: 'publico', testMatch: /chaos-public\.spec\.ts/, use: { ...devices['Desktop Chrome'], channel: 'chrome' } },
    // Só com E2E_LOGADO: o "login" espera você entrar no navegador, e o "logado" precisa desse login salvo
    ...(process.env.E2E_LOGADO ? loggedInProjects() : []),
  ],
});

function loggedInProjects() {
  return [
    { name: 'login', testMatch: /auth\.setup\.ts/, use: { ...devices['Desktop Chrome'], channel: 'chrome', headless: false } },
    {
      name: 'logado',
      testMatch: /chaos-app\.spec\.ts/,
      use: { ...devices['Pixel 7'], channel: 'chrome', storageState: AUTH_FILE },
    },
  ];
}
