// CT-PAG: assinaturas pelo Google Play (src/lib/billing-products.ts e a regra da Edge Function billing-sync)
import { describe, expect, it } from '@jest/globals';

import { currentSubscriptionId, productId } from '@/lib/billing-products';

import {
  computePlanUpdate,
  parseProduct,
  userIdsFromEvent,
  type CurrentProfile,
} from '../../supabase/functions/_shared/billing-state';

const NOW = Date.parse('2026-12-04T12:00:00Z');
const future = '2027-01-04T12:00:00Z';
const past = '2026-11-01T12:00:00Z';
const paid: CurrentProfile = { plan_tier: 'pro', subscription_status: 'active', trial_ends_at: past };
const trial: CurrentProfile = { plan_tier: 'pro', subscription_status: 'trialing', trial_ends_at: future };
const UID = '5ce11fbb-b674-4ad1-8484-5a89b9af2b7e';

describe('Assinaturas Google Play (RevenueCat)', () => {
  it('CT-PAG-01: produto do app e leitura no servidor usam o mesmo id', () => {
    expect(productId('basic', 'monthly')).toBe('basico:mensal');
    expect(productId('enterprise', 'yearly')).toBe('empresarial:anual');
    expect(parseProduct('intermediario:anual')).toEqual({ tier: 'pro', cycle: 'yearly' });
    expect(parseProduct('basico', 'mensal')).toEqual({ tier: 'basic', cycle: 'monthly' });
    expect(parseProduct('outro:mensal')).toBeNull();
    expect(currentSubscriptionId(['outro:x', 'basico:anual'])).toBe('basico');
    expect(currentSubscriptionId([])).toBeNull();
  });

  it('CT-PAG-02: assinatura em vigor ativa o plano mais alto', () => {
    const r = computePlanUpdate(
      { 'basico:mensal': { expires_date: future }, 'empresarial:anual': { expires_date: future } },
      trial,
      NOW,
    );
    expect(r).toEqual({ plan_tier: 'enterprise', subscription_status: 'active', billing_cycle: 'yearly' });
  });

  it('CT-PAG-03: carência do Google mantém ativo; suspensa vira past_due; vencida vira canceled', () => {
    expect(
      computePlanUpdate(
        { 'basico:mensal': { expires_date: past, grace_period_expires_date: future, billing_issues_detected_at: past } },
        paid,
        NOW,
      )?.subscription_status,
    ).toBe('active');
    expect(
      computePlanUpdate({ 'basico:mensal': { expires_date: past, billing_issues_detected_at: past } }, paid, NOW)
        ?.subscription_status,
    ).toBe('past_due');
    expect(computePlanUpdate({ 'basico:mensal': { expires_date: past } }, paid, NOW)).toEqual({
      plan_tier: 'basic',
      subscription_status: 'canceled',
      billing_cycle: 'monthly',
    });
  });

  it('CT-PAG-04: reembolso não vale; sem compra ou no teste grátis não mexe no perfil', () => {
    expect(computePlanUpdate({ 'basico:mensal': { expires_date: future, refunded_at: past } }, paid, NOW)?.subscription_status).toBe(
      'canceled',
    );
    expect(computePlanUpdate({}, paid, NOW)).toBeNull();
    expect(computePlanUpdate({ 'outro:mensal': { expires_date: future } }, paid, NOW)).toBeNull();
    expect(computePlanUpdate({ 'basico:mensal': { expires_date: past } }, trial, NOW)).toBeNull();
  });

  it('CT-PAG-05: webhook só considera ids de conta (UUID), sem repetir', () => {
    expect(
      userIdsFromEvent({
        app_user_id: UID,
        original_app_user_id: '$RCAnonymousID:abc',
        aliases: [UID, 'x'],
        transferred_to: [UID.toUpperCase()],
      }),
    ).toEqual([UID]);
    expect(userIdsFromEvent(undefined)).toEqual([]);
  });
});
