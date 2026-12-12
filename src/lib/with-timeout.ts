// Limites de tempo para o que depende da internet ou da loja.
//
// Sem limite, uma conexão "meio viva" (sinal fraco, Wi-Fi sem saída para a internet) deixa a
// chamada pendurada por minutos e a tela fica girando. Com o limite, a chamada falha com uma
// mensagem de rede ("timed out"), que o app já trata como "sem conexão" (isNetworkError).

/** Mensagem dos erros de tempo esgotado: reconhecida por isNetworkError e friendlyError. */
export const TIMEOUT_MESSAGE = 'Network request timed out';

export class TimeoutError extends Error {
  constructor(message = TIMEOUT_MESSAGE) {
    super(message);
    this.name = 'TimeoutError';
  }
}

/** Banco e login do Supabase */
export const SUPABASE_TIMEOUT_MS = 15_000;
/** Edge Functions (excluir conta, sincronizar plano): fazem mais trabalho no servidor */
export const FUNCTIONS_TIMEOUT_MS = 30_000;

type FetchFn = typeof fetch;

/**
 * Envolve um fetch para desistir depois de `ms` (ou `msFor(url)`).
 * Um sinal de cancelamento que já venha na chamada continua funcionando.
 */
export function fetchWithTimeout(baseFetch: FetchFn, msFor: number | ((url: string) => number)): FetchFn {
  return (input, init) => {
    const url = typeof input === 'string' ? input : input instanceof URL ? input.href : (input as Request).url;
    const ms = typeof msFor === 'number' ? msFor : msFor(url ?? '');
    const controller = new AbortController();
    let timedOut = false;
    const timer = setTimeout(() => {
      timedOut = true;
      controller.abort();
    }, ms);
    const outer = init?.signal;
    const onOuterAbort = () => controller.abort();
    if (outer) {
      if (outer.aborted) controller.abort();
      else outer.addEventListener('abort', onOuterAbort, { once: true });
    }
    return baseFetch(input, { ...init, signal: controller.signal })
      .catch((e: unknown) => {
        // Cancelado pelo nosso relógio: vira erro de rede com mensagem conhecida.
        // Nome "AbortError": o supabase-js repete leituras que falham (até 3 vezes, com espera),
        // mas não repete as canceladas. Sem isso, um servidor pendurado levava ~1 minuto (4 × 15 s).
        if (timedOut) {
          const err = new TimeoutError();
          err.name = 'AbortError';
          throw err;
        }
        throw e;
      })
      .finally(() => {
        clearTimeout(timer);
        outer?.removeEventListener('abort', onOuterAbort);
      });
  };
}

/**
 * Promessa com prazo: se não terminar em `ms`, rejeita com TimeoutError.
 * A operação original não é cancelada (a loja, por exemplo, não deixa), só deixamos de esperar.
 */
export function withTimeout<T>(promise: Promise<T>, ms: number, message?: string): Promise<T> {
  let timer: ReturnType<typeof setTimeout> | undefined;
  const timeout = new Promise<never>((_, reject) => {
    timer = setTimeout(() => reject(new TimeoutError(message)), ms);
  });
  return Promise.race([promise, timeout]).finally(() => clearTimeout(timer));
}
