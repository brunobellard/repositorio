// Supabase Edge Function: atualiza o plano da conta a partir do RevenueCat (assinaturas do Google Play).
//
// Duas formas de chamar:
//   1. Webhook do RevenueCat (Integrations > Webhooks), com o cabeçalho
//      "Authorization: Bearer <REVENUECAT_WEBHOOK_SECRET>". Atualiza as contas citadas no evento.
//   2. O próprio app, logo depois da compra ou de "Restaurar compras", com o JWT de quem está logado.
//      Atualiza só a conta dona do token.
// Nos dois casos o plano NÃO vem do corpo da requisição: a função pergunta ao RevenueCat
// (que confere a compra com o Google) e grava o resultado. Ninguém consegue se dar um plano.
//
// Publicar (o webhook do RevenueCat não manda JWT do Supabase, por isso --no-verify-jwt;
// a função confere o segredo ou o JWT ela mesma):
//   npx supabase functions deploy billing-sync --no-verify-jwt
// Segredos (nunca no repositório nem no app):
//   npx supabase secrets set REVENUECAT_SECRET_KEY=sk_... REVENUECAT_WEBHOOK_SECRET=<texto longo aleatório>

import { createClient } from 'npm:@supabase/supabase-js@2';

import { computePlanUpdate, userIdsFromEvent, type RcSubscription } from '../_shared/billing-state.ts';

const SUPABASE_URL = Deno.env.get('SUPABASE_URL')!;
const SERVICE_ROLE_KEY = Deno.env.get('SUPABASE_SERVICE_ROLE_KEY')!;
const RC_SECRET = Deno.env.get('REVENUECAT_SECRET_KEY') ?? '';
const WEBHOOK_SECRET = Deno.env.get('REVENUECAT_WEBHOOK_SECRET') ?? '';

const CORS = {
  'Access-Control-Allow-Origin': '*',
  'Access-Control-Allow-Headers': 'authorization, x-client-info, apikey, content-type',
  'Access-Control-Allow-Methods': 'POST, OPTIONS',
};
const json = (body: unknown, status = 200) =>
  new Response(JSON.stringify(body), { status, headers: { ...CORS, 'Content-Type': 'application/json' } });

/** Comparação em tempo constante (o segredo do webhook não vaza pelo tempo de resposta). */
function sameSecret(a: string, b: string): boolean {
  const x = new TextEncoder().encode(a);
  const y = new TextEncoder().encode(b);
  let diff = x.length ^ y.length;
  for (let i = 0; i < Math.max(x.length, y.length); i++) diff |= (x[i] ?? 0) ^ (y[i] ?? 0);
  return diff === 0;
}

const admin = createClient(SUPABASE_URL, SERVICE_ROLE_KEY, {
  auth: { autoRefreshToken: false, persistSession: false },
});

async function syncUser(userId: string): Promise<'updated' | 'unchanged' | 'no-profile'> {
  const res = await fetch(`https://api.revenuecat.com/v1/subscribers/${encodeURIComponent(userId)}`, {
    headers: { Authorization: `Bearer ${RC_SECRET}`, 'Content-Type': 'application/json' },
    signal: AbortSignal.timeout(10000),
  });
  if (!res.ok) throw new Error(`RevenueCat ${res.status}`);
  const body = (await res.json()) as { subscriber?: { subscriptions?: Record<string, RcSubscription> } };

  const { data: profile, error } = await admin
    .from('profiles')
    .select('plan_tier, subscription_status, trial_ends_at, billing_cycle')
    .eq('id', userId)
    .maybeSingle();
  if (error) throw error;
  if (!profile) return 'no-profile';

  const update = computePlanUpdate(body.subscriber?.subscriptions ?? {}, profile);
  if (
    !update ||
    (update.plan_tier === profile.plan_tier &&
      update.subscription_status === profile.subscription_status &&
      update.billing_cycle === profile.billing_cycle)
  ) {
    return 'unchanged';
  }
  const { error: upErr } = await admin.from('profiles').update(update).eq('id', userId);
  if (upErr) throw upErr;
  return 'updated';
}

Deno.serve(async (req) => {
  if (req.method === 'OPTIONS') return new Response('ok', { headers: CORS });
  if (req.method !== 'POST') return json({ error: 'Método não permitido' }, 405);
  if (!RC_SECRET) return json({ error: 'Pagamento não configurado' }, 503);

  const token = req.headers.get('Authorization')?.replace(/^Bearer\s+/i, '') ?? '';
  if (!token) return json({ error: 'Não autenticado' }, 401);

  let userIds: string[];
  if (WEBHOOK_SECRET && sameSecret(token, WEBHOOK_SECRET)) {
    const payload = (await req.json().catch(() => null)) as { event?: Record<string, unknown> } | null;
    userIds = userIdsFromEvent(payload?.event);
    // Evento de teste do painel ou só com ids anônimos: nada a fazer, mas responde 200 para não repetir
    if (userIds.length === 0) return json({ ok: true, ignored: true });
  } else {
    const { data, error } = await admin.auth.getUser(token);
    if (error || !data?.user) return json({ error: 'Sessão inválida' }, 401);
    userIds = [data.user.id];
  }

  try {
    const results: Record<string, string> = {};
    for (const id of userIds) results[id] = await syncUser(id);
    return json({ ok: true, results });
  } catch (e) {
    console.error('billing-sync', userIds, e);
    // 500 faz o RevenueCat tentar de novo mais tarde
    return json({ error: 'Não foi possível atualizar o plano agora.' }, 500);
  }
});
