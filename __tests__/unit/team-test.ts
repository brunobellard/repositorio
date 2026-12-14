// CT-EQP: equipe do plano Empresarial (src/lib/team.ts e conflito por profissional em src/lib/recurrence.ts)
import { describe, expect, it } from '@jest/globals';

import { seriesToExtend, slotConflict } from '@/lib/recurrence';
import { blockAppliesTo, blocksOf, commissionReport, doesServices, hoursOf, matchesFilter, professionalLabel } from '@/lib/team';
import type { Professional, ScheduleBlock, Transaction } from '@/types';

import { appt, local, weekHours } from '../fixtures';

const ana: Professional = { id: 'ana', name: 'Ana', color: '#6B8E78', isActive: true, position: 0 };
const bia: Professional = { id: 'bia', name: 'Bia', color: '#5B8DB8', serviceIds: ['unha'], isActive: true, position: 1 };

describe('conflito de horário por profissional', () => {
  const ctx = { blocks: [], businessHours: weekHours };
  const daAna = appt({ professionalId: 'ana', startsAt: local(2030, 3, 4, 9).toISOString(), endsAt: local(2030, 3, 4, 10).toISOString() });
  const daDona = appt({ startsAt: local(2030, 3, 4, 9).toISOString(), endsAt: local(2030, 3, 4, 10).toISOString() });

  it('CT-EQP-01 outra profissional no mesmo horário não ocupa a agenda da titular', () => {
    expect(slotConflict(local(2030, 3, 4, 9), 60, { ...ctx, appointments: [daAna] })).toBeNull();
  });

  it('CT-EQP-02 a mesma profissional no mesmo horário conflita', () => {
    expect(slotConflict(local(2030, 3, 4, 9), 60, { ...ctx, appointments: [daAna], professionalId: 'ana' })).toBe(
      'Horário ocupado',
    );
  });

  it('CT-EQP-03 atendimento da titular não ocupa a agenda da profissional', () => {
    expect(slotConflict(local(2030, 3, 4, 9), 60, { ...ctx, appointments: [daDona], professionalId: 'ana' })).toBeNull();
    expect(slotConflict(local(2030, 3, 4, 9), 60, { ...ctx, appointments: [daDona] })).toBe('Horário ocupado');
  });

  it('CT-EQP-04 série sem fim continua conferindo só a agenda da profissional dela', () => {
    const now = local(2030, 3, 1, 8);
    const last = appt({
      id: 'ult',
      professionalId: 'ana',
      recurrenceGroupId: 'g1',
      recurrenceRule: 'FREQ=WEEKLY;INTERVAL=1',
      startsAt: local(2030, 3, 4, 9).toISOString(),
      endsAt: local(2030, 3, 4, 10).toISOString(),
    });
    // A titular ocupa a próxima semana no mesmo horário: não impede a sessão da Ana
    const dona = appt({ id: 'dona', startsAt: local(2030, 3, 11, 9).toISOString(), endsAt: local(2030, 3, 11, 10).toISOString() });
    const [ext] = seriesToExtend([last, dona], { blocks: [], businessHours: weekHours }, now);
    expect(ext.dates[0].getTime()).toBe(local(2030, 3, 11, 9).getTime());
  });
});

describe('nomes, serviços e filtro', () => {
  it('CT-EQP-05 titular aparece pelo primeiro nome com "(você)"', () => {
    expect(professionalLabel(undefined, [ana], 'Maria Souza')).toBe('Maria (você)');
    expect(professionalLabel(undefined, [ana], '')).toBe('Você');
    expect(professionalLabel('ana', [ana], 'Maria')).toBe('Ana');
  });

  it('CT-EQP-06 profissional sem lista faz todos os serviços; com lista, só os dela', () => {
    expect(doesServices(ana, ['cabelo'])).toBe(true);
    expect(doesServices(bia, ['unha'])).toBe(true);
    expect(doesServices(bia, ['unha', 'cabelo'])).toBe(false);
    expect(doesServices(undefined, ['cabelo'])).toBe(true);
  });

  it('CT-EQP-07 filtro da Agenda: todas, titular e uma profissional', () => {
    const dona = { professionalId: undefined };
    const daAna = { professionalId: 'ana' };
    expect(matchesFilter(dona, 'all') && matchesFilter(daAna, 'all')).toBe(true);
    expect(matchesFilter(dona, '')).toBe(true);
    expect(matchesFilter(daAna, '')).toBe(false);
    expect(matchesFilter(daAna, 'ana')).toBe(true);
    expect(matchesFilter(dona, 'ana')).toBe(false);
  });
});

describe('horário e folgas por profissional (fase 2)', () => {
  const fechadoSegunda = weekHours.map((h) => (h.dayOfWeek === 1 ? { ...h, isOpen: false } : h));
  const carla: Professional = { id: 'carla', name: 'Carla', color: '#D08C3A', isActive: true, position: 2, hours: fechadoSegunda };
  const folga = (p: Partial<ScheduleBlock>): ScheduleBlock => ({
    id: 'b',
    startsAt: local(2030, 3, 4).toISOString(),
    endsAt: local(2030, 3, 5).toISOString(),
    allDay: true,
    reason: 'Folga',
    ...p,
  });

  it('CT-EQP-08 profissional sem horário próprio segue o do estúdio; com horário próprio, o dela', () => {
    expect(hoursOf(undefined, [carla], weekHours)).toBe(weekHours);
    expect(hoursOf('ana', [ana, carla], weekHours)).toBe(weekHours);
    expect(hoursOf('carla', [ana, carla], weekHours)).toBe(fechadoSegunda);
  });

  it('CT-EQP-09 folga do estúdio vale para todas; só da titular não vale para a equipe; da profissional só para ela', () => {
    expect(blockAppliesTo(folga({}), undefined) && blockAppliesTo(folga({}), 'ana')).toBe(true);
    expect(blockAppliesTo(folga({ ownerOnly: true }), undefined)).toBe(true);
    expect(blockAppliesTo(folga({ ownerOnly: true }), 'ana')).toBe(false);
    expect(blockAppliesTo(folga({ professionalId: 'ana' }), 'ana')).toBe(true);
    expect(blockAppliesTo(folga({ professionalId: 'ana' }), undefined)).toBe(false);
    expect(blockAppliesTo(folga({ professionalId: 'ana' }), 'bia')).toBe(false);
  });

  it('CT-EQP-10 conflito usa o horário e as folgas de quem atende', () => {
    const blocks = [folga({ professionalId: 'ana' })];
    const segunda9 = local(2030, 3, 4, 9);
    // Carla não trabalha segunda; a titular sim
    expect(slotConflict(segunda9, 60, { appointments: [], blocks: [], businessHours: hoursOf('carla', [carla], weekHours) })).toBe(
      'Estúdio fechado',
    );
    // Folga da Ana não fecha a agenda da titular
    expect(slotConflict(segunda9, 60, { appointments: [], blocks: blocksOf(blocks, undefined), businessHours: weekHours })).toBeNull();
    expect(slotConflict(segunda9, 60, { appointments: [], blocks: blocksOf(blocks, 'ana'), businessHours: weekHours })).toBe('Folga');
  });
});

describe('comissão por profissional (fase 3)', () => {
  const from = new Date('2030-03-01T00:00:00.000Z');
  const to = new Date('2030-04-01T00:00:00.000Z');
  const ana40: Professional = { ...ana, commissionPercent: 40 };
  const tx = (p: Partial<Transaction>): Transaction => ({
    id: 't',
    type: 'despesa',
    amount: 10,
    category: 'Comissão',
    occurredAt: '2030-03-10T12:00:00.000Z',
    grossAmount: 10,
    feeAmount: 0,
    netAmount: 10,
    ...p,
  });

  it('CT-EQP-11 comissão sobre os serviços concluídos, sem deslocamento, descontando o já pago', () => {
    const list = [
      appt({ id: '1', status: 'concluido', professionalId: 'ana', totalPrice: 120, travelFee: 20 }),
      appt({ id: '2', status: 'concluido', professionalId: 'ana', totalPrice: 50 }),
      appt({ id: '3', status: 'confirmado', professionalId: 'ana', totalPrice: 999 }), // não concluído
      appt({ id: '4', status: 'concluido', professionalId: 'ana', totalPrice: 80, startsAt: '2030-04-02T13:00:00.000Z' }), // outro mês
      appt({ id: '5', status: 'concluido', totalPrice: 70 }), // titular
    ];
    const rows = commissionReport(list, [tx({ amount: 20, professionalId: 'ana' }), tx({ amount: 5 })], [ana40], 'Você', '#000', from, to);
    expect(rows[0]).toMatchObject({ name: 'Você', served: 1, revenue: 70, commission: 0, due: 0 });
    expect(rows[1]).toMatchObject({ name: 'Ana', served: 2, revenue: 150, commission: 60, paid: 20, due: 40 });
  });

  it('CT-EQP-12 pagou mais que a comissão: nada a pagar; desativada sem movimento fica de fora', () => {
    const inativa: Professional = { ...bia, isActive: false, commissionPercent: 50 };
    const rows = commissionReport(
      [appt({ status: 'concluido', professionalId: 'ana', totalPrice: 100 })],
      [tx({ amount: 100, professionalId: 'ana' })],
      [ana40, inativa],
      'Você',
      '#000',
      from,
      to,
    );
    expect(rows.map((r) => r.name)).toEqual(['Você', 'Ana']);
    expect(rows[1]).toMatchObject({ commission: 40, paid: 100, due: 0 });
  });
});
