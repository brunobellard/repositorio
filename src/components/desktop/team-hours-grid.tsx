// Computador, Equipe: grade da semana com o horário de cada pessoa (pessoas nas linhas, dias nas colunas).
import { router } from 'expo-router';
import { Pressable, Text, View } from 'react-native';

import { useStore } from '@/data/store';
import { WEEKDAYS_SHORT } from '@/lib/dates';
import { hoursOf, professionalLabel } from '@/lib/team';
import { colors } from '@/theme/colors';

export function TeamHoursGrid() {
  const { professionals, profile, businessHours } = useStore();
  const people = [
    { id: undefined as string | undefined, name: professionalLabel(undefined, professionals, profile.ownerName), color: colors.primary },
    ...professionals.filter((p) => p.isActive).map((p) => ({ id: p.id as string | undefined, name: p.name, color: p.color })),
  ];
  // Semana começando na segunda, como a grade da Agenda
  const days = [1, 2, 3, 4, 5, 6, 0];

  return (
    <View className="mt-6">
      <Text className="mb-2 text-xs font-semibold uppercase tracking-wider text-muted">Horários da semana</Text>
      <View className="overflow-hidden rounded-card border border-line bg-surface">
        <View className="flex-row border-b border-line bg-bg px-4 py-2">
          <Text style={{ flex: 1.6 }} className="text-[11px] font-semibold uppercase tracking-wider text-muted">
            Pessoa
          </Text>
          {days.map((d) => (
            <Text key={d} style={{ flex: 1 }} className="text-center text-[11px] font-semibold uppercase tracking-wider text-muted">
              {WEEKDAYS_SHORT[d]}
            </Text>
          ))}
        </View>
        {people.map((p, i) => {
          const hours = hoursOf(p.id, professionals, businessHours);
          const own = !p.id || !!professionals.find((x) => x.id === p.id)?.hours?.length;
          return (
            <Pressable
              key={p.id ?? 'titular'}
              accessibilityRole="button"
              accessibilityLabel={`Horários de ${p.name}`}
              onPress={() => router.push({ pathname: '/ajustes/horarios', params: p.id ? { who: p.id } : {} })}
              className={`flex-row items-center px-4 py-2.5 hover:bg-bg ${i ? 'border-t border-line' : ''}`}>
              <View style={{ flex: 1.6 }} className="flex-row items-center pr-2">
                <View className="mr-2 h-2.5 w-2.5 rounded-full" style={{ backgroundColor: p.color }} />
                <View className="flex-1">
                  <Text numberOfLines={1} className="text-[14px] font-medium text-ink">
                    {p.name}
                  </Text>
                  {!own ? <Text className="text-[11px] text-muted">horário do estúdio</Text> : null}
                </View>
              </View>
              {days.map((d) => {
                const h = hours.find((x) => x.dayOfWeek === d);
                return (
                  <View key={d} style={{ flex: 1 }} className="items-center px-0.5">
                    {h?.isOpen ? (
                      <View className="w-full items-center rounded-lg bg-primary-soft py-1">
                        <Text className="text-[12px] font-medium text-primary-dark">
                          {h.openTime}–{h.closeTime}
                        </Text>
                        {h.breakStart && h.breakEnd ? (
                          <Text className="text-[10px] text-muted">
                            pausa {h.breakStart}–{h.breakEnd}
                          </Text>
                        ) : null}
                      </View>
                    ) : (
                      <Text className="text-[12px] text-muted">folga</Text>
                    )}
                  </View>
                );
              })}
            </Pressable>
          );
        })}
      </View>
      <Text className="mt-2 text-[12px] text-muted">Clique numa linha para mudar horários e folgas.</Text>
    </View>
  );
}
