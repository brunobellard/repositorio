// Peças compartilhadas pelos testes de resiliência (CT-RES): Supabase falso e módulos nativos em memória.
// Use dentro das fábricas de jest.mock com require('../mocks/resilience').
import { jest } from '@jest/globals';

/** Resposta do Supabase sem internet (mesmo formato que o supabase-js devolve) */
export const NET_ERROR = { data: null, error: { message: 'TypeError: Network request failed' } };

let queryResult: unknown = NET_ERROR;
/** Muda o que toda consulta falsa devolve */
export function setQueryResult(r: unknown) {
  queryResult = r;
}

/** Consulta falsa: qualquer encadeamento (.from().select().eq()…) termina com o resultado atual. */
export function fakeQuery(): unknown {
  const fn = () => proxy;
  const proxy: unknown = new Proxy(fn, {
    get: (_t, prop) => {
      if (prop === 'then') {
        return (ok: (v: unknown) => unknown, ko: (e: unknown) => unknown) => Promise.resolve(queryResult).then(ok, ko);
      }
      return fn;
    },
    apply: () => proxy,
  });
  return proxy;
}

export const auth = {
  getSession: jest.fn<() => Promise<unknown>>(),
  onAuthStateChange: jest.fn(() => ({ data: { subscription: { unsubscribe: jest.fn() } } })),
  refreshSession: jest.fn(async () => ({ error: { message: 'Network request failed' } })),
  storageKey: 'sb-teste-auth-token',
  storage: { getItem: jest.fn<(k: string) => Promise<string | null>>(async () => null) },
};

export const supabaseModule = {
  isSupabaseConfigured: true,
  supabase: {
    auth,
    from: () => fakeQuery(),
    rpc: () => fakeQuery(),
    functions: { invoke: async () => NET_ERROR },
  },
  friendlyError: (e: { message?: string } | null) => e?.message ?? 'erro',
};

export const netInfoModule = {
  __esModule: true,
  default: { fetch: async () => ({ isConnected: true, isInternetReachable: true }), addEventListener: () => () => {} },
};

export const telemetryModule = {
  TelemetryService: { captureError: jest.fn(), trackEvent: jest.fn(), identifyUser: jest.fn(), init: jest.fn() },
  wrapRouteErrorBoundary: (c: unknown) => c,
};

export function expoRouterModule() {
  const actual = jest.requireActual<Record<string, unknown>>('expo-router');
  return {
    ...actual,
    router: { push: jest.fn(), navigate: jest.fn(), back: jest.fn(), replace: jest.fn() },
    useLocalSearchParams: () => ({}),
    useSegments: () => [],
    useFocusEffect: () => {},
    Stack: { Screen: () => null },
    Link: ({ children }: { children: unknown }) => children,
  };
}
