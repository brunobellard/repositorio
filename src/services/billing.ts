// Cobrança das assinaturas.
//
// Provedor ativo: RevenueCat (Google Play Billing) no app Android, ligado pela variável
// EXPO_PUBLIC_REVENUECAT_ANDROID_KEY (ver src/services/revenuecat.native.ts).
// Na web e sem a chave, a assinatura aparece como "em breve" (cobrança pela web: Stripe ou Mercado Pago, depois).
//
// Fluxo:
//   1. o app chama startCheckout(plano, ciclo) e a loja cobra a profissional;
//   2. a Edge Function billing-sync (chamada pelo app e pelo webhook do RevenueCat), com a service role,
//      confere a compra no RevenueCat e atualiza profiles.plan_tier / subscription_status / billing_cycle;
//   3. o app recarrega o perfil e libera os recursos.
// A profissional nunca altera o próprio plano pelo app: o banco bloqueia (migração de planos).
import type { BillingCycle, PlanTier } from '@/constants/plans';
import { revenueCatProvider } from '@/services/revenuecat';

export type CheckoutResult =
  | { status: 'redirected' } // abriu o pagamento (web/loja)
  | { status: 'purchased' } // compra concluída (ex: RevenueCat)
  | { status: 'cancelled' }
  | { status: 'unavailable'; message: string };

export interface BillingProvider {
  readonly id: 'none' | 'revenuecat' | 'stripe' | 'mercadopago';
  startCheckout(plan: Exclude<PlanTier, 'free'>, cycle: BillingCycle, userId: string): Promise<CheckoutResult>;
  /** Recupera uma assinatura já paga (troca de celular, reinstalação). Devolve true se achou uma ativa. */
  restore?(userId: string): Promise<boolean>;
  /** Abrir a área de gerenciamento/cancelamento da assinatura */
  manageSubscription?(userId: string): Promise<void>;
}

/** Enquanto nenhum provedor estiver configurado, a assinatura não é cobrada. */
const notConfigured: BillingProvider = {
  id: 'none',
  async startCheckout() {
    return {
      status: 'unavailable',
      message: 'O pagamento das assinaturas ainda não foi ativado. Em breve você poderá assinar por aqui.',
    };
  },
};

export const billingProvider: BillingProvider = revenueCatProvider ?? notConfigured;

export const billingConfigured = () => billingProvider.id !== 'none';
