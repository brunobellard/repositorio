// CT-RES: resiliência de rede. Supabase sem internet ou pendurado e Play Store (RevenueCat) lenta
// nunca deixam a tela girando para sempre: a chamada desiste no prazo e vira mensagem em português.
import { afterEach, beforeEach, describe, expect, it, jest } from '@jest/globals';

// Módulos nativos em memória (no Jest não há celular)
jest.mock('@react-native-async-storage/async-storage', () =>
  require('@react-native-async-storage/async-storage/jest/async-storage-mock'),
);
jest.mock('@react-native-community/netinfo', () => ({
  __esModule: true,
  default: { fetch: async () => ({ isConnected: true, isInternetReachable: true }), addEventListener: () => () => {} },
}));

import { storeErrorMessage, STORE_TIMEOUT_MS } from '@/lib/billing-errors';
import { friendlyError, supabase } from '@/lib/supabase';
import {
  fetchWithTimeout,
  SUPABASE_TIMEOUT_MS,
  TIMEOUT_MESSAGE,
  TimeoutError,
  withTimeout,
} from '@/lib/with-timeout';
import { isNetworkError } from '@/services/offlineSync';

/** fetch que nunca responde (Wi-Fi sem saída), mas obedece ao cancelamento */
function hangingFetch(): typeof fetch {
  return ((_input: unknown, init?: RequestInit) =>
    new Promise((_resolve, reject) => {
      init?.signal?.addEventListener('abort', () => reject(new Error('Aborted')));
    })) as typeof fetch;
}

/** Avança o relógio falso aos poucos até a promessa terminar (ou até `maxMs`). Devolve o tempo gasto. */
async function settle(p: Promise<unknown>, maxMs: number, stepMs = 500): Promise<number> {
  let done = false;
  p.then(
    () => (done = true),
    () => (done = true),
  );
  let elapsed = 0;
  while (!done && elapsed < maxMs) {
    await jest.advanceTimersByTimeAsync(stepMs);
    elapsed += stepMs;
  }
  return elapsed;
}

const realFetch = globalThis.fetch;
afterEach(() => {
  globalThis.fetch = realFetch;
  jest.useRealTimers();
});

describe('limite de tempo (fetchWithTimeout / withTimeout)', () => {
  beforeEach(() => {
    jest.useFakeTimers();
  });

  it('CT-RES-01: fetch pendurado desiste no prazo com erro de rede conhecido', async () => {
    const f = fetchWithTimeout(hangingFetch(), 1_000);
    const p = f('https://exemplo.test/x');
    const assertion = expect(p).rejects.toBeInstanceOf(TimeoutError);
    await jest.advanceTimersByTimeAsync(1_000);
    await assertion;
    expect(isNetworkError({ message: TIMEOUT_MESSAGE })).toBe(true);
    expect(friendlyError({ message: `TimeoutError: ${TIMEOUT_MESSAGE}` })).toMatch(/Sem conexão/);
  });

  it('CT-RES-02: resposta rápida passa direto e o relógio é desligado', async () => {
    const ok = jest.fn(async () => new Response('{}', { status: 200 })) as unknown as typeof fetch;
    const res = await fetchWithTimeout(ok, 1_000)('https://exemplo.test/x');
    expect(res.status).toBe(200);
    expect(jest.getTimerCount()).toBe(0);
  });

  it('CT-RES-03: cancelamento de quem chamou continua valendo (não vira "tempo esgotado")', async () => {
    const f = fetchWithTimeout(hangingFetch(), 60_000);
    const controller = new AbortController();
    const p = f('https://exemplo.test/x', { signal: controller.signal });
    controller.abort();
    await expect(p).rejects.toThrow('Aborted');
    expect(jest.getTimerCount()).toBe(0);
  });

  it('CT-RES-04: prazo por endereço (funções têm mais tempo que o banco)', async () => {
    const f = fetchWithTimeout(hangingFetch(), (u) => (u.includes('/functions/') ? 5_000 : 1_000));
    let fnDone = false;
    const fn = f('https://exemplo.test/functions/v1/x').catch(() => {
      fnDone = true;
    });
    await jest.advanceTimersByTimeAsync(1_000);
    expect(fnDone).toBe(false);
    await jest.advanceTimersByTimeAsync(4_000);
    await fn;
    expect(fnDone).toBe(true);
  });
});

describe('Supabase com falha de rede', () => {
  it('CT-RES-05: sem internet, a consulta devolve erro (não lança) e o app reconhece como rede', async () => {
    jest.useFakeTimers();
    globalThis.fetch = jest.fn(async () => {
      throw new TypeError('Network request failed');
    }) as unknown as typeof fetch;
    // O supabase-js tenta de novo até 3 vezes (1 s, 2 s, 4 s) antes de devolver o erro
    const query = Promise.resolve(supabase.from('clients').select('*'));
    await settle(query, 20_000);
    const { data, error } = await query;
    expect(data).toBeNull();
    expect(error).toBeTruthy();
    expect(isNetworkError(error)).toBe(true);
    expect(friendlyError(error)).toMatch(/Sem conexão/);
  });

  it('CT-RES-06: servidor pendurado: a consulta termina no prazo com "sem conexão"', async () => {
    jest.useFakeTimers();
    globalThis.fetch = hangingFetch();
    const query = Promise.resolve(supabase.from('clients').select('*'));
    const elapsed = await settle(query, SUPABASE_TIMEOUT_MS * 2);
    // Terminou no prazo: o tempo esgotado não é repetido (antes: 4 tentativas de 15 s)
    expect(elapsed).toBeLessThanOrEqual(SUPABASE_TIMEOUT_MS + 1_000);
    const { error } = await query;
    expect(error).toBeTruthy();
    expect(isNetworkError(error)).toBe(true);
  });

  it('CT-RES-07: RPC também respeita o prazo', async () => {
    jest.useFakeTimers();
    globalThis.fetch = hangingFetch();
    const call = Promise.resolve(supabase.rpc('public_studio', { p_slug: 'qa-estudio' }));
    await settle(call, SUPABASE_TIMEOUT_MS * 2);
    const { error } = await call;
    expect(isNetworkError(error)).toBe(true);
  });
});

describe('RevenueCat (Play Store) lento ou fora do ar', () => {
  it('CT-RES-08: loja que não responde desiste no prazo com mensagem em português', async () => {
    jest.useFakeTimers();
    const never = new Promise<string[]>(() => {});
    const p = withTimeout(never, STORE_TIMEOUT_MS);
    const assertion = expect(p).rejects.toBeInstanceOf(TimeoutError);
    await jest.advanceTimersByTimeAsync(STORE_TIMEOUT_MS);
    await assertion;
    expect(storeErrorMessage(new TimeoutError())).toMatch(/não respondeu a tempo/);
  });

  it('CT-RES-09: códigos de rede e de instabilidade da loja viram textos claros', () => {
    expect(storeErrorMessage({ code: '10', message: 'Error performing request.' })).toMatch(/Sem conexão/);
    expect(storeErrorMessage({ code: '35' })).toMatch(/Sem conexão/);
    expect(storeErrorMessage({ code: '32' })).toMatch(/Sem conexão/);
    expect(storeErrorMessage({ code: '2' })).toMatch(/instabilidade/);
    expect(storeErrorMessage({ code: '15' })).toMatch(/em andamento/);
    expect(storeErrorMessage(new Error('qualquer coisa'))).toMatch(/Play Store/);
    expect(storeErrorMessage(null)).toMatch(/Play Store/);
  });
});

describe('RevenueCat: fluxo de assinatura com a loja lenta', () => {
  const getProducts = jest.fn<() => Promise<unknown[]>>();
  const syncInvoke = jest.fn(async () => ({ error: null }));

  beforeEach(() => {
    jest.resetModules();
    jest.useFakeTimers();
    process.env.EXPO_PUBLIC_REVENUECAT_ANDROID_KEY = 'goog_teste';
    jest.doMock('react-native', () => ({ Platform: { OS: 'android' }, Linking: { openURL: jest.fn() } }));
    jest.doMock('react-native-purchases', () => ({
      __esModule: true,
      PURCHASES_ERROR_CODE: { PURCHASE_CANCELLED_ERROR: '1' },
      default: {
        configure: jest.fn(),
        getAppUserID: jest.fn(async () => 'u1'),
        logIn: jest.fn(),
        getProducts,
        getCustomerInfo: jest.fn(async () => ({ activeSubscriptions: [] })),
        purchaseStoreProduct: jest.fn(async () => ({})),
        restorePurchases: jest.fn(() => new Promise(() => {})),
        STORE_REPLACEMENT_MODE: { WITH_TIME_PRORATION: 'x' },
      },
    }));
    jest.doMock('@/lib/supabase', () => ({ supabase: { functions: { invoke: syncInvoke } } }));
    jest.doMock('@/services/telemetry', () => ({ TelemetryService: { captureError: jest.fn() } }));
  });

  afterEach(() => {
    delete process.env.EXPO_PUBLIC_REVENUECAT_ANDROID_KEY;
    jest.dontMock('react-native');
    jest.dontMock('react-native-purchases');
    jest.dontMock('@/lib/supabase');
    jest.dontMock('@/services/telemetry');
  });

  function loadProvider() {
    let mod: typeof import('@/services/revenuecat.native') | undefined;
    jest.isolateModules(() => {
      mod = require('@/services/revenuecat.native');
    });
    return mod!.revenueCatProvider!;
  }

  it('CT-RES-10: lista de planos pendurada: "Assinar" volta a responder no prazo', async () => {
    getProducts.mockImplementation(() => new Promise(() => {}));
    const provider = loadProvider();
    const p = provider.startCheckout('basic', 'monthly', 'u1');
    // Outro "TimeoutError" (módulos isolados): compara pelo nome
    const assertion = expect(p).rejects.toMatchObject({ name: 'TimeoutError' });
    await jest.advanceTimersByTimeAsync(STORE_TIMEOUT_MS);
    await assertion;
  });

  it('CT-RES-11: restaurar compras pendurado também desiste (prazo maior)', async () => {
    const provider = loadProvider();
    let failed: unknown;
    const p = provider.restore!('u1').catch((e) => {
      failed = e;
    });
    await jest.advanceTimersByTimeAsync(STORE_TIMEOUT_MS);
    expect(failed).toBeUndefined(); // restaurar tem mais tempo
    await jest.advanceTimersByTimeAsync(60_000);
    await p;
    expect(failed).toMatchObject({ name: 'TimeoutError' });
  });

  it('CT-RES-12: produto não encontrado na loja: avisa "indisponível" sem erro', async () => {
    getProducts.mockResolvedValue([]);
    const provider = loadProvider();
    await expect(provider.startCheckout('basic', 'monthly', 'u1')).resolves.toMatchObject({ status: 'unavailable' });
  });
});
