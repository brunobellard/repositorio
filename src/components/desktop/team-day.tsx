// Computador, Agenda: o dia em colunas, uma para cada pessoa da equipe (titular primeiro).
import { Text, View } from 'react-native';

import { DayTimeline } from '@/components/agenda/day-timeline';
import { hmToMinutes, startOfDay } from '@/lib/dates';
import type { Appointment, BusinessHours, Client, ScheduleBlock } from '@/types';

/** Mesma altura de hora da agenda do dia */
const HOUR_HEIGHT = 76;

export interface TeamColumn {
  /** '' = titular; senão o id da profissional */
  key: string;
  name: string;
  color: string;
  hours: BusinessHours;
  closed: boolean;
  /** Motivo do dia fechado (folga) */
  offLabel?: string;
  appointments: Appointment[];
  blocks: ScheduleBlock[];
}

export function TeamDay({
  day,
  columns,
  fallbackRange,
  clientsById,
  travelBufferMinutes,
  selectedId,
  onPressAppointment,
  onPressBlock,
  onPressSlot,
  onDragAppointment,
}: {
  day: Date;
  columns: TeamColumn[];
  fallbackRange: [number, number];
  clientsById: Map<string, Client>;
  travelBufferMinutes: number;
  selectedId?: string;
  onPressAppointment: (a: Appointment) => void;
  onPressBlock: (b: ScheduleBlock) => void;
  onPressSlot: (minutes: number, key: string) => void;
  onDragAppointment: (a: Appointment, deltaMinutes: number) => void;
}) {
  // Uma faixa de horas só, para as colunas ficarem alinhadas: do primeiro expediente ao último
  const dayStart = startOfDay(day).getTime();
  const mins = (iso: string) => Math.max(0, Math.min(24 * 60, (new Date(iso).getTime() - dayStart) / 60_000));
  let from = Infinity;
  let to = -Infinity;
  for (const c of columns) {
    if (!c.closed && c.hours.isOpen) {
      from = Math.min(from, Math.floor(hmToMinutes(c.hours.openTime) / 60) * 60);
      to = Math.max(to, Math.ceil(hmToMinutes(c.hours.closeTime) / 60) * 60);
    }
    for (const a of c.appointments) {
      from = Math.min(from, Math.floor(mins(a.startsAt) / 60) * 60);
      // Folga para o deslocamento depois do último atendimento
      to = Math.max(to, Math.min(24 * 60, Math.ceil((mins(a.endsAt) + 60) / 60) * 60));
    }
  }
  const range: [number, number] = Number.isFinite(from) ? [from, to] : fallbackRange;
  const marks: number[] = [];
  for (let m = range[0]; m <= range[1]; m += 60) marks.push(m);

  return (
    <View className="mx-4 mt-3">
      <View className="flex-row" style={{ paddingLeft: 52 }}>
        {columns.map((c) => (
          <View key={c.key || 'titular'} className="flex-1 flex-row items-center px-2 pb-1">
            <View className="mr-2 h-2.5 w-2.5 rounded-full" style={{ backgroundColor: c.color }} />
            <Text numberOfLines={1} className="flex-shrink text-[14px] font-semibold text-ink">
              {c.name}
            </Text>
            <Text className="ml-2 text-[12px] text-muted">
              {c.closed ? (c.offLabel ?? 'Não trabalha') : `${c.appointments.length}`}
            </Text>
          </View>
        ))}
      </View>
      <View className="flex-row">
        {/* Horas: uma coluna só, à esquerda (as colunas da equipe ficam com a mesma largura) */}
        <View style={{ width: 52, height: ((range[1] - range[0]) / 60) * HOUR_HEIGHT + 24 }} className="mt-2">
          {marks.map((m) => (
            <Text
              key={m}
              style={{ position: 'absolute', top: ((m - range[0]) / 60) * HOUR_HEIGHT - 8 }}
              className="text-xs text-muted">
              {String(m / 60).padStart(2, '0')}:00
            </Text>
          ))}
        </View>
        {columns.map((c) => (
          <View
            key={c.key || 'titular'}
            style={{ flex: 1, minWidth: 0, borderLeftWidth: 1, borderLeftColor: '#EEE8E6' }}>
            <DayTimeline
              day={day}
              hours={c.hours}
              closed={c.closed}
              fallbackRange={fallbackRange}
              range={range}
              hideLabels
              flush
              appointments={c.appointments}
              blocks={c.blocks}
              clientsById={clientsById}
              onPressAppointment={onPressAppointment}
              onPressBlock={onPressBlock}
              onPressSlot={(m) => onPressSlot(m, c.key)}
              travelBufferMinutes={travelBufferMinutes}
              selectedId={selectedId}
              onDragAppointment={onDragAppointment}
              // Só existe no computador: pausa com listras, como na agenda de uma pessoa só
              hatchBreaks
            />
          </View>
        ))}
      </View>
    </View>
  );
}
