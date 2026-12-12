// Valores a receber: parcelas de pacote e dívidas com data prevista, quitadas da mais antiga para a mais nova.
import { describe, expect, it } from '@jest/globals';

import {
  addMonths,
  clientBalance,
  clientOpenItems,
  dateToDue,
  dueGroup,
  dueToDate,
  packageReceivable,
  splitInstallments,
} from '@/lib/balance';
import type { BalanceEntry } from '@/types';

let n = 0;
const e = (amount: number, kind: BalanceEntry['kind'], extra: Partial<BalanceEntry> = {}): BalanceEntry => ({
  id: `e${++n}`,
  clientId: 'ana',
  amount,
  kind,
  occurredAt: '2026-12-10T12:00:00.000Z',
  ...extra,
});

describe('parcelas', () => {
  it('divide em parcelas mensais e põe os centavos na primeira', () => {
    const p = splitInstallments(100, 3, new Date(2027, 0, 10));
    expect(p.map((x) => x.amount)).toEqual([33.34, 33.33, 33.33]);
    expect(p.map((x) => x.dueDate)).toEqual(['2027-01-10', '2027-02-10', '2027-03-10']);
    expect(p.reduce((t, x) => t + x.amount, 0)).toBeCloseTo(100, 2);
  });

  it('dia 31 vira o último dia dos meses mais curtos', () => {
    expect(dateToDue(addMonths(new Date(2027, 0, 31), 1))).toBe('2027-02-28');
    expect(dateToDue(addMonths(new Date(2028, 0, 31), 1))).toBe('2028-02-29');
  });

  it('data prevista não muda de dia com o fuso', () => {
    expect(dueToDate('2027-01-10').getDate()).toBe(10);
  });
});

describe('o que falta receber', () => {
  it('pagamento quita primeiro a parcela mais antiga', () => {
    const pkg = { clientPackageId: 'p1' };
    const list = [
      e(-100, 'pacote', { ...pkg, dueDate: '2027-02-10' }),
      e(-100, 'pacote', { ...pkg, dueDate: '2027-01-10' }),
      e(-100, 'pacote', { ...pkg, dueDate: '2027-03-10' }),
      e(150, 'pagamento'),
    ];
    const open = clientOpenItems(list, 'ana');
    expect(open.map((i) => [i.dueDate, i.open])).toEqual([
      ['2027-02-10', 50],
      ['2027-03-10', 100],
    ]);
    expect(open.reduce((t, i) => t + i.open, 0)).toBe(-clientBalance(list, 'ana'));
    expect(packageReceivable(list, { id: 'p1', clientId: 'ana' })).toMatchObject({ total: 300, open: 150, paid: 150 });
  });

  it('dívida sem data fica para depois das que têm data', () => {
    const list = [
      e(-40, 'divida', { occurredAt: '2026-11-01T12:00:00.000Z' }),
      e(-60, 'pacote', { dueDate: '2027-03-10' }),
      e(-20, 'uso_credito'),
      e(70, 'pagamento'),
    ];
    // Pool: 70 − 20 = 50, que quita parte da parcela com data
    const open = clientOpenItems(list, 'ana');
    expect(open.map((i) => [i.dueDate, i.open])).toEqual([
      ['2027-03-10', 10],
      [undefined, 40],
    ]);
  });

  it('crédito guardado também abate a dívida', () => {
    const list = [e(-50, 'divida', { dueDate: '2027-01-05' }), e(20, 'credito')];
    expect(clientOpenItems(list, 'ana')[0].open).toBe(30);
  });

  it('crédito desfeito depois de usado vira valor a receber sem data', () => {
    const list = [e(-20, 'uso_credito')];
    const open = clientOpenItems(list, 'ana');
    expect(open).toHaveLength(1);
    expect(open[0].open).toBe(20);
    expect(open[0].dueDate).toBeUndefined();
  });

  it('tudo pago: nada em aberto', () => {
    expect(clientOpenItems([e(-80, 'pacote', { dueDate: '2027-01-10' }), e(80, 'pagamento')], 'ana')).toEqual([]);
  });

  it('separa atrasado, esta semana, mais adiante e sem data', () => {
    const today = new Date(2026, 11, 12);
    expect(dueGroup('2026-12-11', today)).toBe('atrasado');
    expect(dueGroup('2026-12-12', today)).toBe('semana');
    expect(dueGroup('2026-12-19', today)).toBe('semana');
    expect(dueGroup('2026-12-20', today)).toBe('adiante');
    expect(dueGroup(undefined, today)).toBe('sem_data');
  });
});
