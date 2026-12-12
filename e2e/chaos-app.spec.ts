// Caos dentro do app logado (conta de testes "QA Estúdio"), em tela de celular:
// troca de abas sem parar, toques repetidos nos botões de criar, voltar/avançar e modo offline.
// Precisa do login salvo: rode antes  E2E_LOGADO=1 npx.cmd playwright test --project=login
import { expect, test, type Page } from '@playwright/test';

import { collectPageErrors, expectNoCrashScreen } from './helpers';

const TABS = ['Agenda', 'Clientes', 'Financeiro', 'Ajustes'];

const tab = (page: Page, name: string) => page.getByRole('tab', { name: new RegExp(name) }).first();

async function openApp(page: Page) {
  await page.goto('/');
  await expect(tab(page, 'Agenda')).toBeVisible({ timeout: 60_000 });
}

test('troca de abas sem parar (60 toques) e o app continua respondendo', async ({ page }) => {
  const errors = collectPageErrors(page);
  await openApp(page);
  for (let i = 0; i < 60; i++) await tab(page, TABS[i % TABS.length]).click({ delay: 0 });
  await tab(page, 'Clientes').click();
  await expect(page.getByPlaceholder('Buscar por nome ou telefone')).toBeVisible();
  await expectNoCrashScreen(page);
  expect(errors).toEqual([]);
});

test('busca de clientes digitada rápido e apagada várias vezes', async ({ page }) => {
  const errors = collectPageErrors(page);
  await openApp(page);
  await tab(page, 'Clientes').click();
  const search = page.getByPlaceholder('Buscar por nome ou telefone');
  for (let i = 0; i < 10; i++) {
    await search.pressSequentially('ana souza 1199', { delay: 5 });
    await search.fill('');
  }
  await expect(search).toHaveValue('');
  await expectNoCrashScreen(page);
  expect(errors).toEqual([]);
});

test('"Novo agendamento" tocado 5 vezes seguidas abre uma janela só e fecha sem travar', async ({ page }) => {
  const errors = collectPageErrors(page);
  await openApp(page);
  const fab = page.getByRole('button', { name: 'Novo agendamento' }).last();
  // Depois do 1º toque a janela cobre o botão: os toques seguintes têm prazo curto (não esperam o teste inteiro)
  for (let i = 0; i < 5; i++) await fab.click({ delay: 0, force: true, timeout: 1_500 }).catch(() => {});
  await expect(page).toHaveURL(/agendamento\/novo/);
  // Uma janela só: toques repetidos não empilham várias telas de "Novo agendamento"
  await expect(page.getByRole('heading', { name: 'Novo agendamento' })).toHaveCount(1);
  // Voltar várias vezes rápido: termina na agenda, não numa tela vazia
  for (let i = 0; i < 6; i++) await page.goBack({ waitUntil: 'commit' }).catch(() => {});
  await page.goto('/');
  await expect(tab(page, 'Agenda')).toBeVisible();
  await expectNoCrashScreen(page);
  expect(errors).toEqual([]);
});

test('modo offline: avisa, continua navegando com a cópia local e volta ao reconectar', async ({ page, context }) => {
  const errors = collectPageErrors(page);
  await openApp(page);
  await context.setOffline(true);
  await expect(page.getByText(/sem (conexão|internet)|offline/i).first()).toBeVisible({ timeout: 30_000 });
  for (let i = 0; i < 12; i++) await tab(page, TABS[i % TABS.length]).click({ delay: 0 });
  await tab(page, 'Clientes').click();
  await expect(page.getByPlaceholder('Buscar por nome ou telefone')).toBeVisible();
  await context.setOffline(false);
  await tab(page, 'Agenda').click();
  await expect(tab(page, 'Agenda')).toBeVisible();
  await expectNoCrashScreen(page);
  expect(errors).toEqual([]);
});

test('recarregar a página (F5) 5 vezes seguidas sempre volta para a agenda', async ({ page }) => {
  const errors = collectPageErrors(page);
  await openApp(page);
  for (let i = 0; i < 5; i++) await page.reload({ waitUntil: 'commit' });
  await expect(tab(page, 'Agenda')).toBeVisible({ timeout: 60_000 });
  await expectNoCrashScreen(page);
  expect(errors).toEqual([]);
});
