// CT-RES (primeira carga): com o Supabase fora do ar e sem cópia no aparelho, o app mostra
// "Tentar de novo" em vez de ficar no carregando para sempre.
import { describe, expect, it, jest } from '@jest/globals';
import { act, render, screen } from '@testing-library/react-native';
import { Text } from 'react-native';

import { StoreProvider, useStore } from '@/data/store';

import { auth } from '../mocks/resilience';

jest.mock('@react-native-async-storage/async-storage', () =>
  require('@react-native-async-storage/async-storage/jest/async-storage-mock'),
);
jest.mock('@react-native-community/netinfo', () => require('../mocks/resilience').netInfoModule);
jest.mock('@/services/telemetry', () => require('../mocks/resilience').telemetryModule);
jest.mock('@/lib/supabase', () => require('../mocks/resilience').supabaseModule);
jest.mock('expo-router', () => require('../mocks/resilience').expoRouterModule());
jest.mock('@/data/auth', () => ({ useAuth: () => ({ session: { user: { id: 'u-1' } } }) }));

function Probe() {
  const s = useStore();
  return <Text>{`loading:${s.loading} failed:${s.loadFailed} first:${s.firstSync}`}</Text>;
}

const settle = () =>
  act(async () => {
    await new Promise((r) => setTimeout(r, 50));
  });

describe('primeira carga com o Supabase fora do ar', () => {
  it('CT-RES-16: falha de rede: mostra "Tentar de novo" (não fica no carregando)', async () => {
    auth.getSession.mockResolvedValue({ data: { session: null } });
    await render(
      <StoreProvider>
        <Probe />
      </StoreProvider>,
    );
    await settle();
    expect(screen.getByText('loading:true failed:true first:false')).toBeTruthy();
  });

  it('CT-RES-17: erro inesperado na carga: também chega ao "Tentar de novo"', async () => {
    auth.getSession.mockRejectedValue(new Error('quebrou'));
    await render(
      <StoreProvider>
        <Probe />
      </StoreProvider>,
    );
    await settle();
    expect(screen.getByText(/failed:true first:false/)).toBeTruthy();
  });
});
