// Aviso vermelho do PostHog sem internet: o filtro esconde só a falha de rede, com o texto montado
// pela mesma função do React Native que gera o aviso (LogBox).
import { describe, expect, it, jest } from '@jest/globals';

import { POSTHOG_OFFLINE_LOG } from '@/lib/posthog-log';

function errorWithName(name: string, message: string): Error {
  const e = new Error(message);
  e.name = name;
  return e;
}

// Arquivo interno do React Native (sem tipos públicos): é ele que monta o texto do aviso vermelho
const { parseInterpolation } = jest.requireActual<{
  parseInterpolation: (args: unknown[]) => { message: { content: string } };
}>('react-native/Libraries/LogBox/Data/parseLogBoxLog');

/** Texto do aviso como o LogBox monta a partir dos argumentos do console.error. */
function logBoxText(...args: unknown[]): string {
  return parseInterpolation(args).message.content;
}

describe('aviso do PostHog sem internet', () => {
  it('esconde a falha de rede do envio', () => {
    const text = logBoxText(
      'Error while flushing PostHog',
      errorWithName('PostHogFetchNetworkError', 'Network error while fetching PostHog'),
    );
    expect(text).toMatch(POSTHOG_OFFLINE_LOG);
  });

  it('também casa com o formato do terminal do Expo (entre colchetes)', () => {
    expect(
      'Error while flushing PostHog [PostHogFetchNetworkError: Network error while fetching PostHog]',
    ).toMatch(POSTHOG_OFFLINE_LOG);
  });

  it('não esconde erro de resposta do servidor do PostHog nem outros erros', () => {
    const http = logBoxText(
      'Error while flushing PostHog: message=HTTP error while fetching PostHog: status=401, response body=',
      errorWithName('PostHogFetchHttpError', 'HTTP error while fetching PostHog: status=401'),
    );
    expect(http).not.toMatch(POSTHOG_OFFLINE_LOG);
    expect(logBoxText('Erro qualquer', new Error('PostHogFetchNetworkError'))).not.toMatch(POSTHOG_OFFLINE_LOG);
  });
});
