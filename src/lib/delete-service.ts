import { confirmAction, notify } from '@/lib/confirm';
import type { Service } from '@/types';

/**
 * Pergunta e exclui um serviço. Se ele já foi usado em agendamentos ou pacotes, o banco
 * não apaga: tira da lista e de onde se agenda, e o histórico continua com o nome e o preço.
 */
export function confirmDeleteService(
  service: Service,
  deleteService: (id: string) => Promise<'deleted' | 'removed' | 'error'>,
  onDone?: () => void,
) {
  confirmAction(
    'Excluir serviço?',
    `"${service.name}" sai da sua lista e não aparece mais para agendar. Agendamentos, pacotes e o financeiro que já usaram este serviço continuam guardados.`,
    async () => {
      const result = await deleteService(service.id);
      if (result === 'error') return;
      notify('Serviço excluído', result === 'removed' ? 'O histórico com este serviço continua guardado.' : undefined);
      onDone?.();
    },
    'Excluir',
  );
}
