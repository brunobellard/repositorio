// Login da conta de testes para os testes de caos "logado". Abre o Chrome na tela de login e
// ESPERA VOCÊ entrar com a conta "QA Estúdio" (o teste nunca digita senha). Depois de entrar,
// o login fica salvo em e2e/.auth/qa.json (fora do Git) e os testes "logado" usam esse arquivo.
import { expect, test as setup } from '@playwright/test';

import { AUTH_FILE } from '../playwright.config';

setup('entrar na conta de testes (feito por você, no navegador)', async ({ page }) => {
  setup.setTimeout(5 * 60_000);
  await page.goto('/login');
  // Espera sair da tela de login (até 5 minutos para digitar e-mail e senha)
  await expect(page).not.toHaveURL(/\/login/, { timeout: 5 * 60_000 });
  await expect(page.getByText('Agenda').first()).toBeVisible({ timeout: 60_000 });
  await page.context().storageState({ path: AUTH_FILE });
});
