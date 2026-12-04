// Produtos das assinaturas no Google Play (mesma tabela de supabase/functions/_shared/billing-state.ts).
// No Play Console: assinaturas basico, intermediario e empresarial, cada uma com os base plans mensal e anual.
import type { BillingCycle, PlanTier } from '@/constants/plans';

export type PaidTier = Exclude<PlanTier, 'free'>;

export const SUBSCRIPTION_IDS: Record<PaidTier, string> = {
  basic: 'basico',
  pro: 'intermediario',
  enterprise: 'empresarial',
};
export const BASE_PLAN_IDS: Record<BillingCycle, string> = { monthly: 'mensal', yearly: 'anual' };

/** Identificador do produto no RevenueCat: "basico:mensal" */
export const productId = (tier: PaidTier, cycle: BillingCycle) => `${SUBSCRIPTION_IDS[tier]}:${BASE_PLAN_IDS[cycle]}`;

/** Assinatura em vigor a ser trocada (upgrade/downgrade no Google pede o id sem o base plan). */
export function currentSubscriptionId(activeSubscriptions: string[]): string | null {
  const ours = new Set(Object.values(SUBSCRIPTION_IDS));
  return activeSubscriptions.map((p) => p.split(':')[0]).find((id) => ours.has(id)) ?? null;
}
