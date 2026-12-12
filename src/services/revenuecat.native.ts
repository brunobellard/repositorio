// Assinaturas pelo Google Play, via RevenueCat (só no app Android/iOS; na web este arquivo não entra).
//
// Chave pública do SDK (Project settings > API keys > Google Play, começa com goog_):
//   EXPO_PUBLIC_REVENUECAT_ANDROID_KEY no .env.local e nas variáveis do EAS.
// Sem a chave, o app continua mostrando "Assinatura em breve".
//
// A conta no RevenueCat é o id do Supabase: o webhook e a Edge Function billing-sync usam esse id para
// achar o perfil. Depois da compra, o app chama a billing-sync para o plano mudar na hora, sem esperar o webhook.
import { Linking, Platform } from 'react-native';
import Purchases, { PURCHASES_ERROR_CODE, type PurchasesError } from 'react-native-purchases';

import { PLANS, type BillingCycle } from '@/constants/plans';
import { STORE_RESTORE_TIMEOUT_MS, STORE_TIMEOUT_MS } from '@/lib/billing-errors';
import { currentSubscriptionId, productId, SUBSCRIPTION_IDS, type PaidTier } from '@/lib/billing-products';
import { supabase } from '@/lib/supabase';
import { withTimeout } from '@/lib/with-timeout';
import { TelemetryService } from '@/services/telemetry';
import type { BillingProvider, CheckoutResult } from '@/services/billing';

const API_KEY = Platform.OS === 'android' ? process.env.EXPO_PUBLIC_REVENUECAT_ANDROID_KEY : undefined;

let configured = false;

/** Loja demorando: desiste depois do prazo (a tela volta a responder e mostra "não respondeu a tempo"). */
const store = <T>(p: Promise<T>, ms = STORE_TIMEOUT_MS) => withTimeout(p, ms);

/** Configura uma vez e garante que a conta do RevenueCat é a conta logada. */
async function identify(userId: string) {
  if (!configured) {
    Purchases.configure({ apiKey: API_KEY!, appUserID: userId });
    configured = true;
    return;
  }
  if ((await store(Purchases.getAppUserID())) !== userId) await store(Purchases.logIn(userId));
}

/** Pede ao servidor para gravar o plano conferido no RevenueCat (o webhook faz o mesmo, só que depois). */
async function syncPlan() {
  // A compra já está feita: falha aqui não desfaz nada (o webhook atualiza o plano depois),
  // mas vai para o Sentry para sabermos se o plano demorou a aparecer
  try {
    const { error } = await supabase.functions.invoke('billing-sync', { method: 'POST' });
    if (error) TelemetryService.captureError(error, { where: 'billing_sync' });
  } catch (e) {
    TelemetryService.captureError(e, { where: 'billing_sync' });
  }
}

const isCancelled = (e: unknown) =>
  (e as PurchasesError)?.userCancelled === true ||
  (e as PurchasesError)?.code === PURCHASES_ERROR_CODE.PURCHASE_CANCELLED_ERROR;

export const revenueCatProvider: BillingProvider | null = API_KEY
  ? {
      id: 'revenuecat',

      async startCheckout(tier: PaidTier, cycle: BillingCycle, userId: string): Promise<CheckoutResult> {
        if (PLANS[tier].comingSoon) {
          return { status: 'unavailable', message: `O plano ${PLANS[tier].name} chega em breve.` };
        }
        await identify(userId);
        const wanted = productId(tier, cycle);
        const products = await store(Purchases.getProducts(Object.values(SUBSCRIPTION_IDS)));
        const product = products.find((p) => p.identifier === wanted);
        if (!product) {
          return {
            status: 'unavailable',
            message: 'Este plano ainda não está disponível na Play Store. Tente de novo mais tarde.',
          };
        }
        // Já assina (outro plano ou outro ciclo): o Google troca na hora e converte o que falta
        // do período atual em tempo no plano novo, sem cobrar duas vezes
        const info = await store(Purchases.getCustomerInfo());
        const current = currentSubscriptionId(info.activeSubscriptions);
        const change = current
          ? { oldProductIdentifier: current, replacementMode: Purchases.STORE_REPLACEMENT_MODE.WITH_TIME_PRORATION }
          : null;
        // Sem prazo aqui: é a tela de pagamento da Play Store, que espera a pessoa
        try {
          await Purchases.purchaseStoreProduct(product, change);
        } catch (e) {
          if (isCancelled(e)) return { status: 'cancelled' };
          throw e;
        }
        await syncPlan();
        return { status: 'purchased' };
      },

      async restore(userId: string) {
        await identify(userId);
        const info = await store(Purchases.restorePurchases(), STORE_RESTORE_TIMEOUT_MS);
        await syncPlan();
        return currentSubscriptionId(info.activeSubscriptions) !== null;
      },

      async manageSubscription(userId: string) {
        await identify(userId);
        const info = await store(Purchases.getCustomerInfo());
        // Sem assinatura ativa, abre a lista de assinaturas da conta Google
        await Linking.openURL(info.managementURL ?? 'https://play.google.com/store/account/subscriptions');
      },
    }
  : null;
