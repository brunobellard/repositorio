// BUG-044: tela de recurso fora do plano, aberta pelo endereço direto, mostra o aviso e não o formulário.
import { beforeEach, describe, expect, it, jest } from '@jest/globals';
import { render, screen } from '@testing-library/react-native';
import { Text } from 'react-native';

import { PlanGate } from '@/components/plan-gate';

const mockProfile = { planTier: 'free', subscriptionStatus: 'active', trialEndsAt: undefined as string | undefined };
jest.mock('expo-router', () => require('../mocks/resilience').expoRouterModule());
jest.mock('@/data/store', () => ({
  useStore: () => ({ profile: mockProfile, clients: [], appointments: [], services: [] }),
}));

const gate = (feature: 'cardFees' | 'retentionCRM' | 'packages') => (
  <PlanGate feature={feature}>
    <Text>formulário</Text>
  </PlanGate>
);

describe('PlanGate', () => {
  beforeEach(() => {
    Object.assign(mockProfile, { planTier: 'free', subscriptionStatus: 'active', trialEndsAt: undefined });
  });

  it.each(['cardFees', 'retentionCRM', 'packages'] as const)('Free não abre %s', async (feature) => {
    await render(gate(feature));
    expect(screen.queryByText('formulário')).toBeNull();
    expect(screen.getByText('Ver planos')).toBeTruthy();
  });

  it('Básico abre taxas, mas não pacotes', async () => {
    mockProfile.planTier = 'basic';
    const r = await render(gate('cardFees'));
    expect(screen.getByText('formulário')).toBeTruthy();
    await r.rerender(gate('packages'));
    expect(screen.queryByText('formulário')).toBeNull();
    expect(screen.getByText(/Disponível no plano Intermediário/)).toBeTruthy();
  });

  it('teste grátis vencido vale como Free', async () => {
    Object.assign(mockProfile, { planTier: 'pro', subscriptionStatus: 'trialing', trialEndsAt: '2020-01-01T00:00:00Z' });
    await render(gate('packages'));
    expect(screen.queryByText('formulário')).toBeNull();
  });
});
