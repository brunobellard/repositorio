// Mensagens em português para os erros da loja (RevenueCat / Google Play).
// Os códigos vêm de PURCHASES_ERROR_CODE (react-native-purchases): o SDK manda o número como texto em error.code.
import { TimeoutError } from '@/lib/with-timeout';

/** Prazo para a loja responder (configurar, listar planos, ler a assinatura). A tela de pagamento em si não tem prazo. */
export const STORE_TIMEOUT_MS = 20_000;
/** Restaurar compras consulta o histórico na loja: pode demorar mais */
export const STORE_RESTORE_TIMEOUT_MS = 45_000;

// NETWORK_ERROR, PRODUCT_REQUEST_TIMED_OUT_ERROR, OFFLINE_CONNECTION_ERROR
const NETWORK_CODES = new Set(['10', '32', '35']);
// STORE_PROBLEM_ERROR, UNEXPECTED_BACKEND_RESPONSE_ERROR, UNKNOWN_BACKEND_ERROR
const STORE_DOWN_CODES = new Set(['2', '12', '16']);

/** Texto para a profissional quando assinar, restaurar ou abrir a assinatura falha. */
export function storeErrorMessage(e: unknown): string {
  if (e instanceof TimeoutError) {
    return 'A Play Store não respondeu a tempo. Confira a internet e tente de novo.';
  }
  const code = String((e as { code?: unknown } | null)?.code ?? '');
  const message = String((e as { message?: unknown } | null)?.message ?? '');
  if (NETWORK_CODES.has(code) || /network|offline|timed? ?out|failed to fetch/i.test(message)) {
    return 'Sem conexão com a Play Store. Confira a internet e tente de novo.';
  }
  if (code === '15') return 'Já existe uma operação com a loja em andamento. Aguarde alguns segundos.';
  if (code === '3') return 'Compras não estão permitidas neste aparelho (confira as restrições da conta Google).';
  if (code === '20') return 'O pagamento está pendente na Play Store. O plano será liberado quando for aprovado.';
  if (STORE_DOWN_CODES.has(code)) return 'A Play Store está com instabilidade. Tente de novo em alguns minutos.';
  return 'Não foi possível falar com a Play Store agora. Tente de novo em instantes.';
}
