// Regras da assinatura vendida pelo Google Play (via RevenueCat), sem nada de Deno ou do app:
// usadas pela Edge Function billing-sync e conferidas nos testes (__tests__/unit/billing-test.ts).
//
// Produtos no Play Console (Monetizar > Assinaturas):
//   basico        -> base plans "mensal" e "anual"
//   intermediario -> base plans "mensal" e "anual"
//   empresarial   -> base plans "mensal" e "anual"
// No RevenueCat, o produto aparece como "<assinatura>:<base plan>", por exemplo "basico:mensal".
// O app usa a mesma tabela em src/lib/billing-products.ts: se mudar aqui, mude lá.

export type PaidTier = 'basic' | 'pro' | 'enterprise';
export type Cycle = 'monthly' | 'yearly';
export type Status = 'trialing' | 'active' | 'past_due' | 'canceled';

export const SUBSCRIPTION_IDS: Record<PaidTier, string> = {
  basic: 'basico',
  pro: 'intermediario',
  enterprise: 'empresarial',
};
export const BASE_PLAN_IDS: Record<Cycle, string> = { monthly: 'mensal', yearly: 'anual' };

const RANK: Record<PaidTier, number> = { basic: 1, pro: 2, enterprise: 3 };

/** "basico:mensal" (ou "basico" + base plan à parte) -> plano e ciclo. Produto desconhecido -> null. */
export function parseProduct(productId: string, basePlanId?: string | null): { tier: PaidTier; cycle: Cycle } | null {
  const [sub, plan = basePlanId ?? ''] = productId.split(':');
  const tier = (Object.keys(SUBSCRIPTION_IDS) as PaidTier[]).find((t) => SUBSCRIPTION_IDS[t] === sub);
  if (!tier) return null;
  return { tier, cycle: plan === BASE_PLAN_IDS.yearly ? 'yearly' : 'monthly' };
}

/** Uma assinatura como a API v1 do RevenueCat devolve (GET /v1/subscribers/{id}, campo subscriptions). */
export interface RcSubscription {
  expires_date?: string | null;
  grace_period_expires_date?: string | null;
  billing_issues_detected_at?: string | null;
  refunded_at?: string | null;
  purchase_date?: string | null;
  product_plan_identifier?: string | null;
}

export interface CurrentProfile {
  plan_tier: string;
  subscription_status: string;
  trial_ends_at: string | null;
}

export interface PlanUpdate {
  plan_tier: PaidTier;
  subscription_status: Status;
  billing_cycle: Cycle;
}

const time = (s?: string | null) => (s ? Date.parse(s) : NaN);

/**
 * Situação do plano a partir das assinaturas do RevenueCat.
 *  * Alguma assinatura em vigor (ou no período de carência do Google) -> 'active' no plano mais alto.
 *  * Nenhuma em vigor: a mais recente com problema de pagamento -> 'past_due'; senão -> 'canceled'
 *    (o banco trata as duas como Free; o plano contratado fica guardado para o "Assinar de novo").
 *  * Nunca comprou nada, ou ainda está no teste grátis e nada está em vigor -> null (não mexe no perfil).
 */
export function computePlanUpdate(
  subscriptions: Record<string, RcSubscription>,
  profile: CurrentProfile,
  now = Date.now(),
): PlanUpdate | null {
  const known = Object.entries(subscriptions)
    .map(([id, s]) => ({ s, product: parseProduct(id, s.product_plan_identifier) }))
    .filter((x): x is { s: RcSubscription; product: { tier: PaidTier; cycle: Cycle } } => x.product !== null);
  if (known.length === 0) return null;

  const inForce = known.filter(({ s }) => {
    if (s.refunded_at) return false;
    const until = Math.max(time(s.expires_date) || 0, time(s.grace_period_expires_date) || 0);
    // Sem data de expiração = vitalícia (não vendemos, mas vale como em vigor)
    return s.expires_date == null || until > now;
  });

  if (inForce.length > 0) {
    const best = inForce.reduce((a, b) => (RANK[b.product.tier] > RANK[a.product.tier] ? b : a));
    return { plan_tier: best.product.tier, subscription_status: 'active', billing_cycle: best.product.cycle };
  }

  // Ainda no teste grátis do próprio app: a assinatura vencida não pode encurtar o teste
  if (profile.subscription_status === 'trialing' && time(profile.trial_ends_at) > now) return null;

  const latest = known.reduce((a, b) => (time(b.s.expires_date) > time(a.s.expires_date) ? b : a));
  return {
    plan_tier: latest.product.tier,
    subscription_status: latest.s.billing_issues_detected_at ? 'past_due' : 'canceled',
    billing_cycle: latest.product.cycle,
  };
}

/** Ids de conta (UUID do Supabase) citados num evento do webhook; ids anônimos do RevenueCat ficam de fora. */
export function userIdsFromEvent(event: Record<string, unknown> | undefined): string[] {
  if (!event) return [];
  const raw: unknown[] = [
    event.app_user_id,
    event.original_app_user_id,
    ...(Array.isArray(event.aliases) ? event.aliases : []),
    ...(Array.isArray(event.transferred_from) ? event.transferred_from : []),
    ...(Array.isArray(event.transferred_to) ? event.transferred_to : []),
  ];
  const uuid = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;
  return [...new Set(raw.filter((v): v is string => typeof v === 'string' && uuid.test(v)).map((v) => v.toLowerCase()))];
}
