// Saldo da cliente: soma dos movimentos (crédito a favor, dívida contra) e totais do Financeiro.
import { describe, expect, it } from '@jest/globals';

import { balancesByClient, balanceTotals, clientBalance } from '@/lib/balance';
import type { BalanceEntry } from '@/types';

const e = (clientId: string, amount: number, kind: BalanceEntry['kind']): BalanceEntry => ({
  id: `${clientId}-${amount}-${kind}`,
  clientId,
  amount,
  kind,
  occurredAt: '2026-12-10T12:00:00.000Z',
});

describe('saldo da cliente', () => {
  it('soma crédito guardado e crédito usado', () => {
    const list = [e('ana', 20, 'credito'), e('ana', -15, 'uso_credito')];
    expect(clientBalance(list, 'ana')).toBe(5);
  });

  it('dívida paga em partes chega a zero sem resto de centavos', () => {
    const list = [e('bia', -100.1, 'divida'), e('bia', 33.37, 'pagamento'), e('bia', 66.73, 'pagamento')];
    expect(clientBalance(list, 'bia')).toBe(0);
    expect(balancesByClient(list).has('bia')).toBe(false);
  });

  it('pagar mais do que deve vira crédito', () => {
    expect(clientBalance([e('cai', -30, 'divida'), e('cai', 50, 'pagamento')], 'cai')).toBe(20);
  });

  it('totais separam o que as clientes devem do crédito que têm', () => {
    const list = [e('ana', 20, 'credito'), e('bia', -40, 'divida'), e('cai', -10, 'divida'), e('cai', 4, 'pagamento')];
    expect(balanceTotals(list)).toEqual({ toReceive: 46, credits: 20 });
  });

  it('cliente sem movimentos tem saldo zero', () => {
    expect(clientBalance([e('ana', 20, 'credito')], 'outra')).toBe(0);
  });
});
