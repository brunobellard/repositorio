// Computador, Agenda: coluna da direita.
// - DaySummary (visão Dia, sem atendimento escolhido): números do dia, horários livres para copiar e atalhos.
// - DayList (visão Mês): os atendimentos do dia escolhido no calendário, em cartões.
import Ionicons from '@expo/vector-icons/Ionicons';
import * as Clipboard from 'expo-clipboard';
import { type ComponentProps, type ReactNode, useEffect, useState } from 'react';
import { Pressable, ScrollView, Text, View } from 'react-native';

import { showToast } from '@/components/toast';
import { StatusPill } from '@/components/ui';
import { formatDayTitle, formatTime } from '@/lib/dates';
import { formatBRL } from '@/lib/format';
import { freeRanges } from '@/lib/hours';
import { colors } from '@/theme/colors';
import type { Appointment, BusinessHours, Client, ScheduleBlock } from '@/types';

type IconName = ComponentProps<typeof Ionicons>['name'];

const hm = (m: number) => `${String(Math.floor(m / 60)).padStart(2, '0')}:${String(m % 60).padStart(2, '0')}`;

function SideFrame({ title, subtitle, children }: { title: string; subtitle?: string; children: ReactNode }) {
  return (
    <View style={{ flex: 1 }} className="overflow-hidden rounded-card border border-line bg-surface">
      <View className="border-b border-line px-5 py-3">
        <Text className="text-[13px] font-semibold uppercase tracking-wider text-muted">{title}</Text>
        {subtitle ? <Text className="mt-0.5 text-[15px] font-semibold text-ink">{subtitle}</Text> : null}
      </View>
      <ScrollView contentContainerStyle={{ padding: 20 }}>{children}</ScrollView>
    </View>
  );
}

function SideButton({
  icon,
  label,
  onPress,
  primary,
}: {
  icon: IconName;
  label: string;
  onPress: () => void;
  primary?: boolean;
}) {
  return (
    <Pressable
      accessibilityRole="button"
      onPress={onPress}
      style={primary ? { backgroundColor: colors.primary } : undefined}
      className={`mb-2 flex-row items-center justify-center rounded-xl px-3 py-2.5 active:opacity-70 ${
        primary ? '' : 'border border-line bg-surface hover:bg-bg'
      }`}>
      <Ionicons name={icon} size={16} color={primary ? colors.onPrimary : colors.ink} />
      <Text className={`ml-2 text-[14px] font-semibold ${primary ? 'text-on-primary' : 'text-ink'}`}>{label}</Text>
    </Pressable>
  );
}

function MiniStat({ label, value }: { label: string; value: string }) {
  return (
    <View className="flex-1 rounded-xl bg-bg px-3 py-2.5">
      <Text className="text-[12px] text-muted">{label}</Text>
      <Text numberOfLines={1} className="text-[18px] font-bold text-ink">
        {value}
      </Text>
    </View>
  );
}

interface DayProps {
  day: Date;
  /** Atendimentos do dia, sem cancelados */
  appointments: Appointment[];
  expected: number;
  onNew: () => void;
  onBlock: () => void;
}

export function DaySummary({
  day,
  appointments,
  expected,
  hours,
  blocks,
  freeNote,
  travelBufferMinutes = 0,
  onShareLink,
  onNew,
  onBlock,
}: DayProps & {
  hours: BusinessHours;
  /** Bloqueios do dia (de horário e de dia inteiro) */
  blocks: ScheduleBlock[];
  /** Em vez da lista de horários livres (dia fechado, folga, ou equipe sem pessoa escolhida) */
  freeNote?: string;
  /** Compartilhar o link de agendamento (só quando o estúdio tem link) */
  onShareLink?: () => void;
  /** Deslocamento depois de atendimento em domicílio (Ajustes), para quem ainda não sincronizou o "ocupado até" */
  travelBufferMinutes?: number;
}) {
  // Relógio: o que já passou sai dos horários livres (atualiza a cada minuto)
  const [now, setNow] = useState(() => new Date());
  useEffect(() => {
    const t = setInterval(() => setNow(new Date()), 60_000);
    return () => clearInterval(t);
  }, []);
  const free = freeNote ? [] : freeRanges(day, hours, appointments, blocks, now, 30, travelBufferMinutes);
  const freeText = free.map(([s, e]) => `${hm(s)}–${hm(e)}`).join(', ');
  const next = appointments
    .filter((a) => new Date(a.startsAt).getTime() > now.getTime())
    .sort((a, b) => a.startsAt.localeCompare(b.startsAt))[0];

  async function copy() {
    const text = `Horários livres ${formatDayTitle(day).toLowerCase()}: ${freeText}.`;
    try {
      await Clipboard.setStringAsync(text);
      showToast('Horários copiados', 'Cole na conversa com a cliente.');
    } catch {
      showToast('Não foi possível copiar', undefined, 'error');
    }
  }

  return (
    <SideFrame title="Resumo do dia" subtitle={formatDayTitle(day)}>
      <View className="flex-row gap-2">
        <MiniStat label="Atendimentos" value={String(appointments.length)} />
        <MiniStat label="Previsto" value={formatBRL(expected)} />
      </View>
      {next ? (
        <Text className="mt-3 text-[13px] text-muted">
          Próximo às <Text className="font-semibold text-ink">{formatTime(next.startsAt)}</Text>
        </Text>
      ) : null}

      <Text className="mb-2 mt-5 text-xs font-semibold uppercase tracking-wider text-muted">Horários livres</Text>
      {freeNote ? (
        <Text className="text-[13px] text-muted">{freeNote}</Text>
      ) : free.length ? (
        <>
          <View className="flex-row flex-wrap">
            {free.map(([s, e]) => (
              <View key={s} className="mb-2 mr-2 rounded-full border border-line bg-bg px-3 py-1">
                <Text className="text-[13px] font-medium text-ink">
                  {hm(s)}–{hm(e)}
                </Text>
              </View>
            ))}
          </View>
          <SideButton icon="copy-outline" label="Copiar horários livres" onPress={copy} />
        </>
      ) : (
        <Text className="text-[13px] text-muted">Nenhum horário livre de 30 minutos ou mais.</Text>
      )}
      {onShareLink ? <SideButton icon="link-outline" label="Compartilhar link" onPress={onShareLink} /> : null}

      <View className="mt-4">
        <SideButton primary icon="add" label="Novo agendamento" onPress={onNew} />
        <SideButton icon="lock-closed-outline" label="Bloquear horário" onPress={onBlock} />
      </View>
      <Text className="mt-1 text-center text-[11px] text-muted">Clique num atendimento para ver os detalhes</Text>
    </SideFrame>
  );
}

export function DayList({
  day,
  appointments,
  expected,
  clientsById,
  professionalOf,
  onOpen,
  onNew,
  onBlock,
}: DayProps & {
  clientsById: Map<string, Client>;
  professionalOf?: (a: Appointment) => { name: string; color: string } | undefined;
  onOpen: (a: Appointment) => void;
}) {
  const sorted = [...appointments].sort((a, b) => a.startsAt.localeCompare(b.startsAt));
  return (
    <SideFrame
      title={`${appointments.length} ${appointments.length === 1 ? 'atendimento' : 'atendimentos'} · ${formatBRL(expected)} previsto`}
      subtitle={formatDayTitle(day)}>
      {sorted.length ? (
        sorted.map((a) => {
          const pro = professionalOf?.(a);
          return (
            <Pressable
              key={a.id}
              accessibilityRole="button"
              accessibilityLabel={`${formatTime(a.startsAt)}, ${clientsById.get(a.clientId)?.name ?? 'Cliente'}`}
              onPress={() => onOpen(a)}
              style={{ borderLeftColor: pro?.color ?? colors.primary }}
              className="mb-2 rounded-xl border border-l-4 border-line bg-surface px-3 py-2.5 hover:bg-bg active:opacity-70">
              <View className="flex-row items-center">
                <Text className="text-[14px] font-bold text-ink">{formatTime(a.startsAt)}</Text>
                <Text numberOfLines={1} className="ml-2 flex-1 text-[14px] font-semibold text-ink">
                  {clientsById.get(a.clientId)?.name ?? 'Cliente'}
                </Text>
                <StatusPill status={a.status} />
              </View>
              <Text numberOfLines={1} className="mt-0.5 text-[12px] text-muted">
                {a.services.map((s) => s.name).join(' + ')} · até {formatTime(a.endsAt)}
                {pro ? ` · com ${pro.name}` : ''}
              </Text>
              <Text className="mt-0.5 text-[13px] text-ink">{formatBRL(a.totalPrice)}</Text>
            </Pressable>
          );
        })
      ) : (
        <Text className="py-2 text-[13px] text-muted">Nenhum atendimento neste dia.</Text>
      )}
      <View className="mt-3">
        <SideButton primary icon="add" label="Novo agendamento neste dia" onPress={onNew} />
        <SideButton icon="lock-closed-outline" label="Bloquear horário" onPress={onBlock} />
      </View>
    </SideFrame>
  );
}
