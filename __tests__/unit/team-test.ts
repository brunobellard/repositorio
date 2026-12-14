// CT-EQP: equipe do plano Empresarial (src/lib/team.ts e conflito por profissional em src/lib/recurrence.ts)
import { describe, expect, it } from '@jest/globals';

import { seriesToExtend, slotConflict } from '@/lib/recurrence';
import { doesServices, matchesFilter, professionalLabel } from '@/lib/team';
import type { Professional } from '@/types';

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
