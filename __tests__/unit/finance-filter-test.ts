// Financeiro: filtro das transações por forma de pagamento e por serviço.
import { describe, expect, it } from '@jest/globals';

import {
  applyFinanceFilter,
  balanceOf,
  EMPTY_FINANCE_FILTER,
  methodOptions,
  serviceOptions,
  servicesOf,
  toggleIn,
} from '@/lib/finance-filter';
import type { Transaction } from '@/types';

function tx(p: Partial<Transaction> & Pick<Transaction, 'id' | 'type' | 'amount'>): Transaction {
  return {
    category: p.type === 'receita' ? 'Atendimento' : 'Produtos',
    occurredAt: '2026-12-10T12:00:00.000Z',
    grossAmount: p.amount,
    feeAmount: 0,
    netAmount: p.amount,
    ...p,
  };
}

const list: Transaction[] = [
  tx({ id: '1', type: 'receita', amount: 100, description: 'Corte + Escova', appointmentId: 'a1', paymentMethod: 'pix' }),
  tx({ id: '2', type: 'receita', amount: 60, description: 'Escova', appointmentId: 'a2', paymentMethod: 'credito' }),
  tx({ id: '3', type: 'receita', amount: 40, description: 'Manicure', appointmentId: 'a3', paymentMethod: 'debito' }),
  tx({ id: '4', type: 'receita', amount: 300, description: 'Pacote 5 escovas', clientPackageId: 'p1', paymentMethod: 'pix' }),
  tx({ id: '5', type: 'despesa', amount: 50, description: 'Shampoo', paymentMethod: 'pix' }),
  tx({ id: '6', type: 'despesa', amount: 20, description: 'Café' }),
];

describe('filtro do Financeiro', () => {
  it('separa os serviços de um atendimento e ignora pacotes e despesas', () => {
    expect(servicesOf(list[0])).toEqual(['Corte', 'Escova']);
    expect(servicesOf(list[3])).toEqual([]);
    expect(servicesOf(list[4])).toEqual([]);
  });

  it('lista os serviços do mais frequente ao menos', () => {
    expect(serviceOptions(list)).toEqual([
      { name: 'Escova', count: 2 },
      { name: 'Corte', count: 1 },
      { name: 'Manicure', count: 1 },
    ]);
  });

  it('lista só as formas de pagamento que aparecem, na ordem fixa', () => {
    expect(methodOptions(list)).toEqual([
      { method: 'pix', count: 3 },
      { method: 'credito', count: 1 },
      { method: 'debito', count: 1 },
    ]);
  });

  it('sem filtro devolve a lista inteira', () => {
    expect(applyFinanceFilter(list, EMPTY_FINANCE_FILTER)).toBe(list);
  });

  it('formas de pagamento somam entre si (Crédito ou Débito)', () => {
    const r = applyFinanceFilter(list, { methods: ['credito', 'debito'], services: [] });
    expect(r.map((t) => t.id)).toEqual(['2', '3']);
  });

  it('serviço acha também o atendimento com mais de um serviço', () => {
    const r = applyFinanceFilter(list, { methods: [], services: ['Escova'] });
    expect(r.map((t) => t.id)).toEqual(['1', '2']);
  });

  it('serviço e pagamento juntos valem os dois', () => {
    const r = applyFinanceFilter(list, { methods: ['pix'], services: ['Escova'] });
    expect(r.map((t) => t.id)).toEqual(['1']);
  });

  it('saldo do filtrado: entradas menos saídas', () => {
    expect(balanceOf(applyFinanceFilter(list, { methods: ['pix'], services: [] }))).toBe(350);
    expect(balanceOf([])).toBe(0);
  });

  it('marca e desmarca', () => {
    expect(toggleIn(['pix'], 'credito')).toEqual(['pix', 'credito']);
    expect(toggleIn(['pix', 'credito'], 'pix')).toEqual(['credito']);
  });
});
