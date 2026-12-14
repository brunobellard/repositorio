// Horários livres do dia (painel "Resumo do dia" da Agenda no computador).
import { describe, expect, it } from '@jest/globals';

import { freeRanges } from '@/lib/hours';
import { appt, block, local, weekHours } from '../fixtures';

const monday = local(2030, 3, 4); // segunda
const hours = weekHours[1]; // 09:00–18:00, pausa 12:00–13:00
const before = local(2030, 3, 3, 20); // véspera: o dia inteiro ainda está por vir
const iso = (h: number, m = 0) => local(2030, 3, 4, h, m).toISOString();

describe('horários livres do dia', () => {
  it('sem atendimentos: expediente com a pausa fora', () => {
    expect(freeRanges(monday, hours, [], [], before)).toEqual([
      [9 * 60, 12 * 60],
      [13 * 60, 18 * 60],
    ]);
  });

  it('tira atendimentos e bloqueios de horário; cancelado não ocupa', () => {
    const list = [
      appt({ id: 'a', startsAt: iso(9), endsAt: iso(10, 30) }),
      appt({ id: 'b', startsAt: iso(14), endsAt: iso(15), status: 'cancelado' }),
    ];
    const blocks = [block({ allDay: false, startsAt: iso(16), endsAt: iso(17) })];
    expect(freeRanges(monday, hours, list, blocks, before)).toEqual([
      [10 * 60 + 30, 12 * 60],
      [13 * 60, 16 * 60],
      [17 * 60, 18 * 60],
    ]);
  });

  it('hoje: começa no próximo quarto de hora e ignora sobras curtas', () => {
    const list = [appt({ startsAt: iso(13), endsAt: iso(17, 40) })];
    expect(freeRanges(monday, hours, list, [], local(2030, 3, 4, 10, 7))).toEqual([[10 * 60 + 15, 12 * 60]]);
  });

  it('domicílio: o deslocamento depois do atendimento também ocupa (BUG-034)', () => {
    // Gravado pelo banco: ocupado até 10:15
    const synced = appt({ startsAt: iso(9), endsAt: iso(9, 45), locationType: 'home_service', busyUntil: iso(10, 15) });
    expect(freeRanges(monday, hours, [synced], [], before)[0]).toEqual([10 * 60 + 15, 12 * 60]);
    // Ainda sem o "ocupado até": usa o deslocamento atual (30 min)
    const offline = appt({ startsAt: iso(9), endsAt: iso(9, 45), locationType: 'home_service' });
    expect(freeRanges(monday, hours, [offline], [], before, 30, 30)[0]).toEqual([10 * 60 + 15, 12 * 60]);
    // No estúdio, sem deslocamento
    const fixed = appt({ startsAt: iso(9), endsAt: iso(9, 45) });
    expect(freeRanges(monday, hours, [fixed], [], before, 30, 30)[0]).toEqual([9 * 60 + 45, 12 * 60]);
  });

  it('dia fechado ou que já passou: nada livre', () => {
    expect(freeRanges(local(2030, 3, 3), weekHours[0], [], [], before)).toEqual([]);
    expect(freeRanges(monday, hours, [], [], local(2030, 3, 5, 8))).toEqual([]);
  });
});
