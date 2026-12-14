import Ionicons from '@expo/vector-icons/Ionicons';
import { Pressable, Text, View } from 'react-native';

import { Segmented } from '@/components/ui';
import {
  addDays,
  isSameDay,
  MONTHS,
  chunkWeeks,
  monthGrid,
  startOfDay,
  weekDays,
  WEEKDAYS_SHORT,
} from '@/lib/dates';
import { colors } from '@/theme/colors';

/** 'semana' = faixa da semana + o dia escolhido (rótulo Dia); 'grade' = semana em 7 colunas */
export type CalendarMode = 'semana' | 'grade' | 'mes';

interface Props {
  mode: CalendarMode;
  onModeChange: (m: CalendarMode) => void;
  selected: Date;
  onSelect: (d: Date) => void;
  /** quantidade de agendamentos ativos por dia, chave = toDateString() */
  counts: Map<string, number>;
  /** dias inteiros bloqueados, chave = toDateString() */
  blockedDays: Set<string>;
  /** Computador: no mês, mostra também "2 atend." em cada dia */
  showCounts?: boolean;
  /** Computador: setas, mês e Dia/Semana/Mês ficam na barra fixa de cima (CalendarBar) */
  hideNav?: boolean;
}

/** Avança ou volta uma semana (Dia/Semana) ou um mês */
function shiftPeriod(mode: CalendarMode, selected: Date, dir: 1 | -1) {
  if (mode !== 'mes') return addDays(selected, 7 * dir);
  return new Date(selected.getFullYear(), selected.getMonth() + dir, 1);
}

/**
 * Computador: barra fixa da Agenda, igual nas três visões. Setas e mês juntos à esquerda,
 * Dia | Semana | Mês sempre no mesmo lugar à direita.
 */
export function CalendarBar({
  mode,
  onModeChange,
  selected,
  onSelect,
}: Pick<Props, 'mode' | 'onModeChange' | 'selected' | 'onSelect'>) {
  const days = mode === 'mes' ? monthGrid(selected) : weekDays(selected);
  const first = days[0];
  const last = days[days.length - 1];
  const crossMonth = mode !== 'mes' && first.getMonth() !== last.getMonth();
  const label = crossMonth
    ? `${MONTHS[first.getMonth()].slice(0, 3)}–${MONTHS[last.getMonth()].slice(0, 3)} ${last.getFullYear()}`
    : `${MONTHS[selected.getMonth()]} ${selected.getFullYear()}`;
  return (
    <View className="mx-4 mb-3 flex-row items-center justify-between rounded-card border border-line bg-surface px-4 py-2.5">
      <View className="flex-row items-center gap-3">
        <Pressable
          accessibilityRole="button"
          accessibilityLabel="Período anterior"
          onPress={() => onSelect(shiftPeriod(mode, selected, -1))}
          hitSlop={8}
          className="rounded-full p-1.5 hover:bg-bg">
          <Ionicons name="chevron-back" size={18} color={colors.ink} />
        </Pressable>
        <Text numberOfLines={1} style={{ minWidth: 150 }} className="text-center text-[16px] font-semibold text-ink">
          {label}
        </Text>
        <Pressable
          accessibilityRole="button"
          accessibilityLabel="Próximo período"
          onPress={() => onSelect(shiftPeriod(mode, selected, 1))}
          hitSlop={8}
          className="rounded-full p-1.5 hover:bg-bg">
          <Ionicons name="chevron-forward" size={18} color={colors.ink} />
        </Pressable>
      </View>
      <View style={{ width: 260 }}>
        <Segmented
          value={mode}
          onChange={onModeChange}
          options={[
            { value: 'semana', label: 'Dia' },
            { value: 'grade', label: 'Semana' },
            { value: 'mes', label: 'Mês' },
          ]}
        />
      </View>
    </View>
  );
}

export function CalendarHeader({ mode, onModeChange, selected, onSelect, counts, blockedDays, showCounts, hideNav }: Props) {
  const withCounts = !!showCounts && mode === 'mes';
  const today = startOfDay(new Date());
  const days = mode === 'mes' ? monthGrid(selected) : weekDays(selected);
  const first = days[0];
  const last = days[days.length - 1];
  const crossMonth = mode !== 'mes' && first.getMonth() !== last.getMonth();

  function shift(dir: 1 | -1) {
    onSelect(shiftPeriod(mode, selected, dir));
  }

  // Computador, Semana: a grade já mostra os dias; a barra de cima tem a navegação
  if (hideNav && mode === 'grade') return null;

  return (
    <View className="mx-4 rounded-card border border-line bg-surface px-3 pb-3 pt-3">
      {/* Sem espaço (fonte grande, tela estreita): o seletor desce para a linha de baixo em vez de cortar o mês */}
      {hideNav ? null : (
      <View className={`flex-row flex-wrap items-center ${mode === 'grade' ? '' : 'mb-3'}`} style={{ rowGap: 8 }}>
        <View className="mr-2 flex-row items-center" style={{ flexGrow: 1, flexShrink: 0 }}>
        <Pressable accessibilityRole="button" accessibilityLabel="Período anterior" onPress={() => shift(-1)} hitSlop={10} className="p-1">
          <Ionicons name="chevron-back" size={20} color={colors.ink} />
        </Pressable>
        {crossMonth ? (
          // Semana que passa de um mês para o outro (ex: 29/11 a 05/12): "Nov–Dez" e o ano embaixo
          <View className="ml-1" style={{ flexGrow: 1, flexShrink: 0 }}>
            <Text numberOfLines={1} maxFontSizeMultiplier={1.2} className="text-[15px] font-semibold leading-5 text-ink">
              {MONTHS[first.getMonth()].slice(0, 3)}–{MONTHS[last.getMonth()].slice(0, 3)}
            </Text>
            <Text numberOfLines={1} className="text-[11px] leading-3 text-muted">
              {first.getFullYear() === last.getFullYear()
                ? first.getFullYear()
                : `${first.getFullYear()}/${String(last.getFullYear()).slice(2)}`}
            </Text>
          </View>
        ) : (
          <Text numberOfLines={1} maxFontSizeMultiplier={1.2} style={{ flexGrow: 1, flexShrink: 0 }} className="ml-1 text-[15px] font-semibold text-ink">
            {MONTHS[selected.getMonth()].slice(0, 3)} {selected.getFullYear()}
          </Text>
        )}
        <Pressable accessibilityRole="button" accessibilityLabel="Próximo período" onPress={() => shift(1)} hitSlop={10} className="p-1">
          <Ionicons name="chevron-forward" size={20} color={colors.ink} />
        </Pressable>
        </View>
        <View className="ml-auto">
          <Segmented
            fit
            value={mode}
            onChange={onModeChange}
            options={[
              { value: 'semana', label: 'Dia' },
              { value: 'grade', label: 'Semana' },
              { value: 'mes', label: 'Mês' },
            ]}
          />
        </View>
      </View>
      )}

      {mode === 'grade' ? null : (
      <>
      <View className="flex-row">
        {WEEKDAYS_SHORT.map((w) => (
          <Text key={w} className="flex-1 text-center text-[11px] font-medium text-muted">
            {w}
          </Text>
        ))}
      </View>

      <View className="mt-1">
        {chunkWeeks(days).map((week) => (
        <View key={week[0].toDateString()} className="flex-row">
        {week.map((d) => {
          const key = d.toDateString();
          const isSel = isSameDay(d, selected);
          const isToday = isSameDay(d, today);
          const outside = mode === 'mes' && d.getMonth() !== selected.getMonth();
          const count = counts.get(key) ?? 0;
          const blocked = blockedDays.has(key);
          return (
            <Pressable accessibilityRole="button" accessibilityLabel={d.toLocaleDateString('pt-BR', { weekday: 'long', day: 'numeric', month: 'long' })} accessibilityState={{ selected: !!isSel }}
              key={key}
              onPress={() => onSelect(d)}
              className={`flex-1 items-center ${withCounts ? 'rounded-xl py-1.5 hover:bg-bg' : 'py-1'}`}>
              <View
                className={`h-9 w-9 items-center justify-center rounded-full ${
                  isSel ? 'bg-primary' : isToday ? 'bg-primary-soft' : ''
                }`}>
                <Text
                  className={`text-[15px] ${
                    isSel
                      ? 'font-bold text-on-primary'
                      : outside
                        ? 'text-line'
                        : blocked
                          ? 'text-muted line-through'
                          : isToday
                            ? 'font-bold text-primary-dark'
                            : 'text-ink'
                  }`}>
                  {d.getDate()}
                </Text>
              </View>
              <View className="mt-0.5 h-1.5 flex-row">
                {Array.from({ length: Math.min(count, 3) }).map((_, i) => (
                  <View
                    key={i}
                    className="mx-[1px] h-1 w-1 rounded-full"
                    style={{ backgroundColor: outside ? colors.line : colors.primary }}
                  />
                ))}
              </View>
              {withCounts ? (
                <Text numberOfLines={1} className="h-4 text-[11px] leading-4 text-muted">
                  {count && !outside ? `${count} atend.` : ''}
                </Text>
              ) : null}
            </Pressable>
          );
        })}
        </View>
        ))}
      </View>
      </>
      )}
    </View>
  );
}
