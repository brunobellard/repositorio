// Aniversariantes da semana (tela Hoje no computador): hoje e os próximos dias, virando mês e ano.
import { describe, expect, it } from '@jest/globals';

import { upcomingBirthdays } from '@/lib/recall';
import { client, local } from '../fixtures';

describe('aniversariantes dos próximos dias', () => {
  it('inclui hoje e os 6 dias seguintes, em ordem', () => {
    const list = upcomingBirthdays(
      [
        client({ id: 'a', name: 'Ana', birthDate: '1990-12-20' }),
        client({ id: 'b', name: 'Bia', birthDate: '1985-12-14' }),
        client({ id: 'c', name: 'Cris', birthDate: '1992-12-21' }),
        client({ id: 'd', name: 'Duda', birthDate: '1992-12-13' }),
      ],
      local(2026, 12, 14, 15),
    );
    expect(list.map((b) => [b.client.name, b.inDays])).toEqual([
      ['Bia', 0],
      ['Ana', 6],
    ]);
    expect(list[0].age).toBe(41);
  });

  it('vira o ano: 2 de janeiro aparece no fim de dezembro', () => {
    const list = upcomingBirthdays([client({ id: 'a', name: 'Ana', birthDate: '2000-01-02' })], local(2026, 12, 29));
    expect(list).toHaveLength(1);
    expect(list[0].inDays).toBe(4);
    expect(list[0].age).toBe(27);
  });

  it('ignora quem não tem nascimento', () => {
    expect(upcomingBirthdays([client({ id: 'a', name: 'Ana' })], local(2026, 12, 14))).toEqual([]);
  });
});
