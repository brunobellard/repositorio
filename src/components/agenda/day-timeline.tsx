import Ionicons from '@expo/vector-icons/Ionicons';
import { type ReactNode, useRef, useState } from 'react';
import { Platform, Pressable, type StyleProp, Text, View, type ViewStyle } from 'react-native';

import { StatusPill } from '@/components/ui';
import { formatTime, hmToMinutes, isSameDay, minutesOfDay, startOfDay } from '@/lib/dates';
import { busyEndMs } from '@/lib/recurrence';
import { formatBRL } from '@/lib/format';
import { colors, statusInfo } from '@/theme/colors';
import { workRanges } from '@/lib/hours';
import type { Appointment, BusinessHours, Client, ScheduleBlock } from '@/types';

/** Ícone de cada status: nos cartões curtos o status não pode depender só da cor (UX-08) */
const STATUS_ICON = {
  pendente: 'time-outline',
  confirmado: 'checkmark-circle-outline',
  concluido: 'checkmark-done-circle',
  cancelado: 'close-circle-outline',
} as const;

const HOUR_HEIGHT = 76;
/** Arrastar no computador: encaixa de 15 em 15 minutos */
const DRAG_STEP_MIN = 15;
const snapMinutes = (dy: number) => Math.round((dy / HOUR_HEIGHT) * 60 / DRAG_STEP_MIN) * DRAG_STEP_MIN;

/**
 * Cartão que dá para arrastar para cima/baixo com o mouse (computador) e soltar num novo horário.
 * Um clique sem arrastar continua abrindo o atendimento.
 */
function DragShell({
  enabled,
  startMin,
  onDrop,
  justDragged,
  style,
  children,
}: {
  enabled: boolean;
  startMin: number;
  onDrop: (deltaMinutes: number) => void;
  justDragged: { current: boolean };
  style: StyleProp<ViewStyle>;
  children: ReactNode;
}) {
  const [delta, setDelta] = useState(0);
  if (!enabled) return <View style={style} pointerEvents="box-none">{children}</View>;
  const onPointerDown = (e: { nativeEvent: { clientY: number; button?: number; preventDefault?: () => void } }) => {
    if (e.nativeEvent.button) return;
    const startY = e.nativeEvent.clientY;
    let moved = false;
    let last = 0;
    const move = (ev: PointerEvent) => {
      const dy = ev.clientY - startY;
      if (Math.abs(dy) > 6) moved = true;
      if (!moved) return;
      ev.preventDefault();
      last = snapMinutes(dy);
      setDelta(last);
    };
    const up = () => {
      document.removeEventListener('pointermove', move);
      document.removeEventListener('pointerup', up, true);
      setDelta(0);
      if (!moved) return;
      // O clique que vem depois de soltar não abre o atendimento
      justDragged.current = true;
      setTimeout(() => (justDragged.current = false), 80);
      if (last) onDrop(last);
    };
    document.addEventListener('pointermove', move);
    document.addEventListener('pointerup', up, true);
  };
  const newStart = startMin + delta;
  return (
    <View
      style={[
        style,
        // Só no navegador: cursor e userSelect não estão em todas as versões do tipo ViewStyle
        { cursor: 'grab', userSelect: 'none' } as unknown as ViewStyle,
        delta ? { transform: [{ translateY: (delta / 60) * HOUR_HEIGHT }], zIndex: 20, opacity: 0.9 } : null,
      ]}
      pointerEvents="box-none"
      {...({ onPointerDown } as object)}>
      {children}
      {delta ? (
        <View pointerEvents="none" style={{ position: 'absolute', top: -22, left: 6 }} className="rounded-md bg-ink px-1.5 py-0.5">
          <Text className="text-[11px] font-bold text-white">
            {String(Math.floor(newStart / 60)).padStart(2, '0')}:{String(((newStart % 60) + 60) % 60).padStart(2, '0')}
          </Text>
        </View>
      ) : null}
    </View>
  );
}
const LABEL_COLUMN = 52;

interface Props {
  day: Date;
  /** Expediente do dia; com closed=true o dia todo aparece indisponível */
  hours: BusinessHours;
  closed: boolean;
  /** Faixa de horas mostrada quando o dia está fechado */
  fallbackRange: [number, number];
  appointments: Appointment[];
  blocks: ScheduleBlock[];
  clientsById: Map<string, Client>;
  onPressAppointment: (a: Appointment) => void;
  onPressBlock: (b: ScheduleBlock) => void;
  onPressSlot: (minutes: number) => void;
  /** Minutos de deslocamento reservados depois de atendimentos em domicílio */
  travelBufferMinutes?: number;
  /** Equipe: nome e cor de quem atende (sem equipe, não mostra) */
  professionalOf?: (a: Appointment) => { name: string; color: string } | undefined;
  /** Faixa de horas fixa (minutos): colunas lado a lado ficam alinhadas */
  range?: [number, number];
  /** Sem a coluna das horas (colunas da equipe depois da primeira) */
  hideLabels?: boolean;
  /** Sem margem lateral (dentro de colunas) */
  flush?: boolean;
  /** Atendimento aberto no painel ao lado (computador) */
  selectedId?: string;
  /** Computador: arrastou o cartão e soltou (minutos a mover, múltiplo de 15) */
  onDragAppointment?: (a: Appointment, deltaMinutes: number) => void;
  /** Computador: pausa com hachura e rótulos de "Pausa"/"Fechado" mais legíveis */
  hatchBreaks?: boolean;
}

/** Listras diagonais suaves na pausa (só no navegador: o estilo vai direto no elemento) */
const HATCH = 'repeating-linear-gradient(135deg, rgba(150, 103, 118, 0.10) 0 6px, transparent 6px 12px)';
const hatchRef = (el: unknown) => {
  const node = el as { style?: { backgroundImage?: string } } | null;
  if (node?.style) node.style.backgroundImage = HATCH;
};

/** Distribui itens sobrepostos lado a lado. */
export function layoutColumns<T extends { startsAt: string; endsAt: string }>(items: T[]) {
  const sorted = [...items].sort((a, b) => a.startsAt.localeCompare(b.startsAt));
  const result: { item: T; col: number; cols: number }[] = [];
  let group: { item: T; col: number }[] = [];
  let groupEnd = '';

  const flush = () => {
    const cols = Math.max(1, ...group.map((g) => g.col + 1));
    group.forEach((g) => result.push({ ...g, cols }));
    group = [];
  };

  for (const item of sorted) {
    if (group.length && item.startsAt >= groupEnd) flush();
    const used = new Set(group.filter((g) => g.item.endsAt > item.startsAt).map((g) => g.col));
    let col = 0;
    while (used.has(col)) col++;
    group.push({ item, col });
    if (group.length === 1 || item.endsAt > groupEnd) groupEnd = item.endsAt;
  }
  flush();
  return result;
}

export function DayTimeline({
  day,
  hours,
  closed,
  fallbackRange,
  appointments,
  blocks,
  clientsById,
  onPressAppointment,
  onPressBlock,
  onPressSlot,
  travelBufferMinutes = 0,
  professionalOf,
  range,
  hideLabels,
  flush,
  selectedId,
  onDragAppointment,
  hatchBreaks,
}: Props) {
  const justDragged = useRef(false);
  const LABEL_WIDTH = hideLabels ? 0 : LABEL_COLUMN;
  // Minutos dentro deste dia (0 a 24h): o que começa na véspera ou termina depois da meia-noite
  // fica cortado na borda do dia, em vez de virar uma altura negativa
  const dayStartMs = startOfDay(day).getTime();
  const mins = (iso: string) => Math.max(0, Math.min(24 * 60, (new Date(iso).getTime() - dayStartMs) / 60_000));
  // Deslocamento gravado em cada atendimento a domicílio (o da época em que foi marcado)
  const travelOf = (a: Appointment) =>
    a.locationType === 'home_service' && a.status !== 'cancelado'
      ? Math.max(0, (busyEndMs(a, travelBufferMinutes) - new Date(a.endsAt).getTime()) / 60_000)
      : 0;
  // Expande o expediente se houver agendamento fora dele
  const open = !closed && hours.isOpen;
  let startMin = open ? Math.floor(hmToMinutes(hours.openTime) / 60) * 60 : fallbackRange[0];
  let endMin = open ? Math.ceil(hmToMinutes(hours.closeTime) / 60) * 60 : fallbackRange[1];
  for (const a of appointments) {
    startMin = Math.min(startMin, Math.floor(mins(a.startsAt) / 60) * 60);
    endMin = Math.max(endMin, Math.min(24 * 60, Math.ceil((mins(a.endsAt) + travelOf(a)) / 60) * 60));
  }
  if (range) [startMin, endMin] = range;
  const hourMarks: number[] = [];
  for (let m = startMin; m < endMin; m += 60) hourMarks.push(m);
  const height = ((endMin - startMin) / 60) * HOUR_HEIGHT;
  const y = (min: number) => ((min - startMin) / 60) * HOUR_HEIGHT;

  const now = new Date();
  const showNow = isSameDay(now, day) && minutesOfDay(now) >= startMin && minutesOfDay(now) <= endMin;

  const timedBlocks = blocks.filter((b) => !b.allDay);

  // Faixas fora do expediente (antes de abrir, pausa, depois de fechar)
  const work = open ? workRanges(hours) : [];
  const unavailable: { from: number; to: number; label: string }[] = [];
  let cursor = startMin;
  for (const [s, e] of work) {
    if (s > cursor) unavailable.push({ from: cursor, to: s, label: cursor === startMin ? 'Fechado' : 'Pausa' });
    cursor = Math.max(cursor, e);
  }
  if (cursor < endMin) unavailable.push({ from: cursor, to: endMin, label: 'Fechado' });
  // Colunas contam o deslocamento: a faixa dele fica na coluna do atendimento, sem passar por baixo de outro
  const laidOut = layoutColumns(
    appointments.map((a) => ({
      a,
      startsAt: new Date(a.startsAt).toISOString(),
      endsAt: new Date(new Date(a.endsAt).getTime() + travelOf(a) * 60_000).toISOString(),
    })),
  ).map(({ item, col, cols }) => ({ item: item.a, col, cols }));

  return (
    <View style={{ height: height + 16 }} className={flush ? 'mt-2' : 'mx-4 mt-2'}>
      {/* Linhas das horas (tocar cria agendamento naquele horário) */}
      {hourMarks.map((m) => (
        <View key={m} style={{ position: 'absolute', top: y(m), left: 0, right: 0, height: HOUR_HEIGHT }}>
          <View className="flex-row">
            <Text style={{ width: LABEL_WIDTH, opacity: hideLabels ? 0 : 1 }} className="-mt-2 text-xs text-muted">
              {String(m / 60).padStart(2, '0')}:00
            </Text>
            <View className="h-px flex-1 bg-line" />
          </View>
          <View style={{ position: 'absolute', left: LABEL_WIDTH, right: 0, top: 0, bottom: 0 }} className="flex-col">
            <Pressable accessibilityRole="button" accessibilityLabel={`Agendar às ${String(Math.floor(m / 60)).padStart(2, '0')}:${String(m % 60).padStart(2, '0')}`} className="flex-1" onPress={() => onPressSlot(m)} />
            <Pressable accessibilityRole="button" accessibilityLabel={`Agendar às ${String(Math.floor((m + 30) / 60)).padStart(2, '0')}:${String((m + 30) % 60).padStart(2, '0')}`} className="flex-1" onPress={() => onPressSlot(m + 30)} />
          </View>
        </View>
      ))}

      {/* Linha final: hora em que o dia termina (ex: 16:00 no sábado) */}
      <View pointerEvents="none" style={{ position: 'absolute', top: y(endMin), left: 0, right: 0 }} className="flex-row">
        <Text style={{ width: LABEL_WIDTH, opacity: hideLabels ? 0 : 1 }} className="-mt-2 text-xs text-muted">
          {String(endMin / 60).padStart(2, '0')}:00
        </Text>
        <View className="h-px flex-1 bg-line" />
      </View>

      {/* Fora do expediente (só visual; o toque continua indo para o horário) */}
      {unavailable.map((u) => (
        <View
          key={u.from}
          ref={hatchBreaks && u.label === 'Pausa' ? hatchRef : undefined}
          pointerEvents="none"
          style={{ position: 'absolute', top: y(u.from), height: y(u.to) - y(u.from), left: LABEL_WIDTH, right: 0, backgroundColor: 'rgba(241, 236, 234, 0.7)' }}
          className="justify-start px-3 pt-1.5">
          {y(u.to) - y(u.from) >= 24 ? (
            <Text className={`text-[11px] font-medium uppercase tracking-wider ${hatchBreaks ? 'text-muted' : 'text-muted/70'}`}>{u.label}</Text>
          ) : null}
        </View>
      ))}

      {/* Bloqueios */}
      {timedBlocks.map((b) => {
        const top = y(mins(b.startsAt));
        const h = y(mins(b.endsAt)) - top;
        return (
          <Pressable accessibilityRole="button"
            key={b.id}
            onPress={() => onPressBlock(b)}
            style={{ position: 'absolute', top, height: h, left: LABEL_WIDTH, right: 0 }}
            className="flex-row items-center rounded-xl border border-dashed border-[#D9D1CF] bg-[#F3EFED] px-3">
            <Ionicons name="lock-closed-outline" size={14} color={colors.muted} />
            <Text className="ml-1.5 text-[13px] font-medium text-muted">
              {b.reason ?? 'Bloqueado'} · {formatTime(b.startsAt)}–{formatTime(b.endsAt)}
            </Text>
          </Pressable>
        );
      })}

      {/* Deslocamento depois dos atendimentos em domicílio */}
      {laidOut
        .filter(({ item: a }) => travelOf(a) > 0 && mins(a.endsAt) < 24 * 60)
        .map(({ item: a, col, cols }) => {
          const travel = Math.round(travelOf(a));
          const from = mins(a.endsAt);
          const top = y(from);
          const h = y(Math.min(24 * 60, from + travel)) - top;
          return (
            <View
              key={`travel-${a.id}`}
              pointerEvents="none"
              style={{ position: 'absolute', top: top + 1, height: h - 2, left: LABEL_WIDTH, right: 0, flexDirection: 'row' }}>
              <View style={{ flex: col }} />
              <View
                style={{ flex: 1 }}
                className="mx-0.5 flex-row items-center overflow-hidden rounded-xl border border-dashed border-[#D9D1CF] bg-[#F3EFED] px-3">
                <Ionicons name="car-outline" size={14} color={colors.muted} />
                {h >= 18 ? (
                  <Text numberOfLines={1} className="ml-1.5 flex-1 text-[12px] font-medium text-muted">
                    {cols > 1 ? `${travel} min` : `Deslocamento · ${travel} min`}
                  </Text>
                ) : null}
              </View>
              <View style={{ flex: cols - col - 1 }} />
            </View>
          );
        })}

      {/* Linha do horário atual: desenhada antes dos cartões, passa por trás deles (UX-19) */}
      {showNow ? (
        <View
          pointerEvents="none"
          style={{ position: 'absolute', top: y(minutesOfDay(now)), left: LABEL_WIDTH - 5, right: 0 }}
          className="flex-row items-center">
          <View className="h-2.5 w-2.5 rounded-full bg-primary" />
          <View className="h-[1.5px] flex-1 bg-primary" />
        </View>
      ) : null}

      {/* Agendamentos */}
      {laidOut.map(({ item: a, col, cols }) => {
        const top = y(mins(a.startsAt));
        const h = Math.max(y(mins(a.endsAt)) - top, 34);
        const client = clientsById.get(a.clientId);
        const st = statusInfo[a.status];
        const compact = h < 60;
        const cancelled = a.status === 'cancelado';
        const pro = professionalOf?.(a);
        return (
          <DragShell
            key={a.id}
            enabled={Platform.OS === 'web' && !!onDragAppointment && (a.status === 'pendente' || a.status === 'confirmado')}
            startMin={mins(a.startsAt)}
            onDrop={(d) => onDragAppointment?.(a, d)}
            justDragged={justDragged}
            style={{
              position: 'absolute',
              top: top + 1,
              height: h - 2,
              left: LABEL_WIDTH,
              right: 0,
            }}>
            <View style={{ flexDirection: 'row', height: '100%' }} pointerEvents="box-none">
              <View style={{ flex: col }} pointerEvents="none" />
              <Pressable accessibilityRole="button"
                accessibilityLabel={`${client?.name ?? 'Cliente'}, ${formatTime(a.startsAt)}, ${a.services.map((s) => s.name).join(' + ')}, ${st.label}${pro ? `, com ${pro.name}` : ''}`}
                onPress={() => {
                  if (!justDragged.current) onPressAppointment(a);
                }}
                style={{ flex: 1, backgroundColor: cancelled ? '#FBFAFA' : colors.surface, opacity: cancelled ? 0.7 : 1, ...(a.id === selectedId ? { borderColor: colors.primary, borderWidth: 2 } : null) }}
                className="mx-0.5 flex-row overflow-hidden rounded-xl border border-line active:opacity-70">
                <View style={{ width: 4, backgroundColor: st.color }} />
                <View className="flex-1 px-2.5 py-1.5">
                  <View className="flex-row items-center justify-between">
                    {compact ? (
                      <Ionicons name={STATUS_ICON[a.status]} size={14} color={st.color} style={{ marginRight: 4 }} />
                    ) : null}
                    {pro && compact ? (
                      // Cartão curto: a inicial de quem atende na cor dela (o nome não cabe)
                      <View
                        className="mr-1 items-center justify-center rounded-full"
                        style={{ backgroundColor: pro.color, width: 16, height: 16, flexShrink: 0 }}>
                        <Text className="text-[10px] font-bold text-white">{pro.name.trim().charAt(0).toUpperCase()}</Text>
                      </View>
                    ) : null}
                    <Text
                      numberOfLines={1}
                      className={`flex-1 text-[14px] font-semibold text-ink ${cancelled ? 'line-through' : ''}`}>
                      {client?.name ?? 'Cliente'}
                    </Text>
                    {!compact && cols === 1 ? (
                      <Text className="ml-2 text-xs font-medium text-muted">{formatBRL(a.totalPrice)}</Text>
                    ) : null}
                  </View>
                  <View className="flex-row items-center">
                    {a.locationType === 'home_service' ? (
                      <Ionicons name="home-outline" size={12} color={colors.primaryDark} style={{ marginRight: 3 }} />
                    ) : null}
                    {a.source === 'online' ? (
                      <Ionicons name="globe-outline" size={12} color={colors.primaryDark} style={{ marginRight: 3 }} />
                    ) : null}
                    {a.recurrenceGroupId ? (
                      <Ionicons name="repeat" size={12} color={colors.muted} style={{ marginRight: 3 }} />
                    ) : null}
                    <Text numberOfLines={1} className="flex-1 text-xs text-muted">
                      {formatTime(a.startsAt)} · {a.services.map((s) => s.name).join(' + ')}
                    </Text>
                  </View>
                  {pro && !compact ? (
                    <View className="mt-0.5 flex-row items-center">
                      <View className="mr-1 h-2 w-2 rounded-full" style={{ backgroundColor: pro.color }} />
                      <Text numberOfLines={1} className="flex-1 text-xs font-medium text-ink">
                        {pro.name}
                      </Text>
                    </View>
                  ) : null}
                  {!compact ? (
                    <View className="mt-1.5">
                      <StatusPill status={a.status} />
                    </View>
                  ) : null}
                </View>
              </Pressable>
              <View style={{ flex: cols - col - 1 }} pointerEvents="none" />
            </View>
          </DragShell>
        );
      })}

    </View>
  );
}
