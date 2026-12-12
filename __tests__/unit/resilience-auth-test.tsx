// CT-RES (login): a leitura da sessão nunca deixa o app preso na tela de abertura.
import { afterEach, describe, expect, it, jest } from '@jest/globals';
import { act, render, screen } from '@testing-library/react-native';
import { Text } from 'react-native';

import { AuthProvider, useAuth } from '@/data/auth';

import { auth } from '../mocks/resilience';

jest.mock('@react-native-async-storage/async-storage', () =>
  require('@react-native-async-storage/async-storage/jest/async-storage-mock'),
);
jest.mock('@react-native-community/netinfo', () => require('../mocks/resilience').netInfoModule);
jest.mock('@/services/telemetry', () => require('../mocks/resilience').telemetryModule);
jest.mock('@/lib/supabase', () => require('../mocks/resilience').supabaseModule);

function Probe() {
  const { loading, session } = useAuth();
  return <Text>{loading ? 'carregando' : session ? `logada:${session.user.id}` : 'sem-sessao'}</Text>;
}

afterEach(() => {
  jest.useRealTimers();
});

describe('login sem resposta do servidor', () => {
  it('CT-RES-13: renovação do login pendurada: abre com a sessão guardada no aparelho', async () => {
    jest.useFakeTimers();
    auth.getSession.mockImplementation(() => new Promise(() => {}));
    auth.storage.getItem.mockResolvedValue(JSON.stringify({ access_token: 'a', refresh_token: 'r', user: { id: 'u-123' } }));
    await render(
      <AuthProvider>
        <Probe />
      </AuthProvider>,
    );
    expect(screen.getByText('carregando')).toBeTruthy();
    await act(async () => {
      await jest.advanceTimersByTimeAsync(20_000);
    });
    expect(screen.getByText('logada:u-123')).toBeTruthy();
  });

  it('CT-RES-14: erro inesperado ao ler o login: vai para o login em vez de travar', async () => {
    auth.getSession.mockRejectedValue(new Error('armazenamento corrompido'));
    auth.storage.getItem.mockResolvedValue(null);
    await render(
      <AuthProvider>
        <Probe />
      </AuthProvider>,
    );
    await act(async () => {});
    expect(screen.getByText('sem-sessao')).toBeTruthy();
  });

  it('CT-RES-15: montar e desmontar 10 vezes seguidas desliga a escuta do login todas as vezes', async () => {
    auth.getSession.mockResolvedValue({ data: { session: null }, error: null });
    auth.onAuthStateChange.mockClear();
    const unsubscribes: jest.Mock[] = [];
    auth.onAuthStateChange.mockImplementation(() => {
      const unsubscribe = jest.fn();
      unsubscribes.push(unsubscribe);
      return { data: { subscription: { unsubscribe } } };
    });
    for (let i = 0; i < 10; i++) {
      const r = await render(
        <AuthProvider>
          <Probe />
        </AuthProvider>,
      );
      await r.unmount();
    }
    expect(unsubscribes.length).toBeGreaterThanOrEqual(10);
    expect(unsubscribes.every((u) => u.mock.calls.length === 1)).toBe(true);
  });
});
