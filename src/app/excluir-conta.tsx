import { LegalPage } from '@/components/legal-page';
import { ACCOUNT_DELETION } from '@/constants/legal';

/** Como excluir a conta (página pública exigida pelo Google Play). */
export default function ExcluirConta() {
  return <LegalPage doc={ACCOUNT_DELETION} current="deletion" />;
}
