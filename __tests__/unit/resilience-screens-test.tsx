// CT-RES (telas): as telas críticas aguentam ser desenhadas muitas vezes seguidas, com muitos dados,
// toques repetidos e busca digitada rápido.
import { describe, expect, it, jest } from '@jest/globals';
import { fireEvent, render as rtlRender, screen } from '@testing-library/react-native';
import type { ReactElement, ReactNode } from 'react';
import { SafeAreaProvider } from 'react-native-safe-area-context';

import Clientes from '@/app/(tabs)/clientes';
import Agenda from '@/app/(tabs)/index';
import { ConnectionError } from '@/components/connection-error';
import { AppErrorFallback } from '@/components/error-fallback';

import { appt, client, weekHours } from '../fixtures';

jest.mock('@react-native-async-storage/async-storage', () =>
  require('@react-native-async-storage/async-storage/jest/async-storage-mock'),
);
jest.mock('@react-native-community/netinfo', () => require('../mocks/resilience').netInfoModule);
jest.mock('@/services/telemetry', () => require('../mocks/resilience').telemetryModule);
jest.mock('@/lib/supabase', () => require('../mocks/resilience').supabaseModule);
jest.mock('expo-router', () => require('../mocks/resilience').expoRouterModule());
jest.mock('@/data/auth', () => ({ useAuth: () => ({ session: { user: { id: 'u-1' } } }) }));
jest.mock('@/data/store', () => ({ useStore: () => require('../mocks/big-store').bigStore }));

const metrics = { frame: { x: 0, y: 0, width: 390, height: 844 }, insets: { top: 47, left: 0, right: 0, bottom: 34 } };
function Providers({ children }: { children: ReactNode }) {
  return <SafeAreaProvider initialMetrics={metrics}>{children}</SafeAreaProvider>;
}
const render = (ui: ReactElement) => rtlRender(ui, { wrapper: Providers });

describe('telas críticas sob uso intenso', () => {
  // Dados grandes, para pegar contas que crescem demais (ex.: "última visita" por cliente)
  const { bigStore } = require('../mocks/big-store') as typeof import('../mocks/big-store');

  it('CT-RES-18: Clientes: 20 redesenhos e busca digitada letra a letra com 400 clientes', async () => {
    const r = await render(<Clientes />);
    for (let i = 0; i < 20; i++) await r.rerender(<Clientes />);
    const search = screen.getByPlaceholderText('Buscar por nome ou telefone');
    const typed = 'Cliente 010';
    for (let i = 1; i <= typed.length; i++) await fireEvent.changeText(search, typed.slice(0, i));
    expect(screen.getByText('Cliente 010')).toBeTruthy();
    await fireEvent.changeText(search, '');
    expect(screen.getByText(`${bigStore.clients.length} cadastradas`)).toBeTruthy();
    await r.unmount();
  });

  it('CT-RES-19: Agenda: 20 redesenhos e "Hoje" tocado 15 vezes seguidas sem quebrar', async () => {
    const r = await render(<Agenda />);
    for (let i = 0; i < 20; i++) await r.rerender(<Agenda />);
    const hoje = screen.getAllByText('Hoje')[0]; // o botão do topo (o calendário também mostra "Hoje")
    for (let i = 0; i < 15; i++) await fireEvent.press(hoje);
    expect(screen.getByText('Agenda')).toBeTruthy();
    await r.unmount();
  });

  it('CT-RES-20: tela de erro: "Tentar de novo" tocado várias vezes seguidas continua respondendo', async () => {
    const retry = jest.fn(async () => {});
    await render(<AppErrorFallback error={new Error('x')} retry={retry} />);
    const button = screen.getByLabelText('Tentar de novo');
    for (let i = 0; i < 5; i++) await fireEvent.press(button);
    expect(retry).toHaveBeenCalledTimes(5);
    expect(screen.getByLabelText('Tentar de novo')).toBeTruthy();
  });

  it('CT-RES-21: página pública sem internet oferece "Tentar de novo"', async () => {
    const onRetry = jest.fn();
    await render(<ConnectionError onRetry={onRetry} />);
    expect(screen.getByText('Sem conexão com a internet')).toBeTruthy();
    await fireEvent.press(screen.getByText('Tentar de novo'));
    expect(onRetry).toHaveBeenCalledTimes(1);
  });

  it('CT-RES-22: dados de exemplo usados de verdade (sanidade da massa)', () => {
    expect(bigStore.appointments.length).toBe(3000);
    expect(weekHours.length).toBe(7);
    expect(appt().id).toBe('a1');
    expect(client().id).toBe('c1');
  });
});
