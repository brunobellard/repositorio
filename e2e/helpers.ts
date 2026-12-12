import type { Page } from '@playwright/test';

/**
 * Junta os erros de JavaScript da página (exceções não tratadas). Ao final de cada teste de caos,
 * a lista tem de estar vazia: travar ou quebrar a tela sob pressão é exatamente o que procuramos.
 */
export function collectPageErrors(page: Page): string[] {
  const errors: string[] = [];
  page.on('pageerror', (e) => errors.push(`${e.name}: ${e.message}`));
  return errors;
}

/** A tela do Expo Router para erros ("Algo deu errado") ou a tela vermelha de erro do React Native */
export async function expectNoCrashScreen(page: Page) {
  const crash = page.getByText(/Algo deu errado nesta tela|Uncaught Error|Something went wrong/);
  if (await crash.count()) throw new Error('A tela de erro apareceu durante o teste de caos');
}

/** Um token que não existe, no formato certo (UUID): a página deve responder "não encontrado" */
export const MISSING_TOKEN = '00000000-0000-4000-8000-000000000000';

/** Link público da conta de testes (QA Estúdio). Se não existir, a página mostra "Link não encontrado". */
export const QA_SLUG = process.env.E2E_SLUG ?? 'qa-estudio';
