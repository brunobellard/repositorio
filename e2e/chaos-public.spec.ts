// Caos nas páginas públicas (sem login): navegação rápida entre rotas, cliques repetidos e modo offline.
import { expect, test, type Page } from '@playwright/test';

import { collectPageErrors, expectNoCrashScreen, MISSING_TOKEN, QA_SLUG } from './helpers';

const ROUTES = ['/termos', '/privacidade', `/agendar/${QA_SLUG}`, `/confirmar/${MISSING_TOKEN}`, '/rota-que-nao-existe', '/login'];

test('navegação rápida entre rotas públicas (3 voltas, sem esperar carregar)', async ({ page }) => {
  const errors = collectPageErrors(page);
  for (let round = 0; round < 3; round++) {
    for (const r of ROUTES) await page.goto(r, { waitUntil: 'commit' });
  }
  // Última parada carrega até o fim e a tela responde
  await page.goto('/termos');
  await expect(page.getByText('Termos de Uso').first()).toBeVisible();
  // Voltar e avançar muitas vezes seguidas
  for (let i = 0; i < 5; i++) {
    await page.goBack({ waitUntil: 'commit' }).catch(() => {});
    await page.goForward({ waitUntil: 'commit' }).catch(() => {});
  }
  await expectNoCrashScreen(page);
  expect(errors).toEqual([]);
});

test('login: "Entrar" clicado 10 vezes com o formulário vazio não trava a tela', async ({ page }) => {
  const errors = collectPageErrors(page);
  await page.goto('/login');
  const entrar = page.getByRole('button', { name: /^Entrar$/ }).first();
  await expect(entrar).toBeVisible();
  for (let i = 0; i < 10; i++) await entrar.click({ delay: 0, force: true });
  // Formulário preenchido rápido e apagado (sem enviar: nada de senha real aqui)
  const email = page.getByPlaceholder(/e-?mail/i).first();
  if (await email.count()) {
    for (let i = 0; i < 5; i++) {
      await email.fill('teste@exemplo.com');
      await email.fill('');
    }
  }
  await expect(entrar).toBeVisible();
  await expectNoCrashScreen(page);
  expect(errors).toEqual([]);
});

/**
 * "Sem internet" para o servidor: corta só as chamadas ao Supabase (o código do app continua vindo
 * do servidor local). É o que a cliente vê quando a conexão cai ao abrir o link.
 */
async function cutSupabase(page: Page) {
  await page.route(/supabase\.co/, (route) => route.abort('internetdisconnected'));
}
const restoreSupabase = (page: Page) => page.unroute(/supabase\.co/);

test('link de agendamento sem internet mostra "sem conexão" e volta ao reconectar', async ({ page }) => {
  const errors = collectPageErrors(page);
  await cutSupabase(page);
  await page.goto(`/agendar/${QA_SLUG}`);
  await expect(page.getByText('Sem conexão com a internet')).toBeVisible({ timeout: 45_000 });
  await expect(page.getByText('Link não encontrado')).toHaveCount(0);
  // "Tentar de novo" clicado várias vezes ainda sem internet: continua mostrando o aviso, sem quebrar
  for (let i = 0; i < 5; i++) await page.getByText('Tentar de novo').click({ delay: 0 }).catch(() => {});
  await expect(page.getByText('Sem conexão com a internet')).toBeVisible({ timeout: 45_000 });
  // Internet de volta: a página carrega (o estúdio ou "Link não encontrado", se o link de testes não existir)
  await restoreSupabase(page);
  await page.getByText('Tentar de novo').click();
  await expect(page.getByText('Sem conexão com a internet')).toHaveCount(0, { timeout: 45_000 });
  await expectNoCrashScreen(page);
  expect(errors).toEqual([]);
});

test('confirmação de horário sem internet mostra "sem conexão" (não "link não encontrado")', async ({ page }) => {
  await cutSupabase(page);
  await page.goto(`/confirmar/${MISSING_TOKEN}`);
  await expect(page.getByText('Sem conexão com a internet')).toBeVisible({ timeout: 45_000 });
  await restoreSupabase(page);
  await page.getByText('Tentar de novo').click();
  await expect(page.getByText('Link não encontrado')).toBeVisible({ timeout: 45_000 });
});

test('modo avião no navegador depois de abrir: o app não quebra ao navegar', async ({ page, context }) => {
  const errors = collectPageErrors(page);
  await page.goto('/termos');
  await expect(page.getByText('Termos de Uso').first()).toBeVisible();
  await context.setOffline(true);
  // Links internos (sem recarregar a página) continuam funcionando sem internet
  await page.getByText('Política de Privacidade').first().click().catch(() => {});
  await page.waitForTimeout(500);
  await context.setOffline(false);
  await expectNoCrashScreen(page);
  expect(errors).toEqual([]);
});
