// Computador: tela "Hoje", o resumo do dia (no celular não aparece: a Agenda já faz esse papel).
import Ionicons from '@expo/vector-icons/Ionicons';
import { router } from 'expo-router';
import { useEffect, useState } from 'react';
import { Pressable, ScrollView, Text, View } from 'react-native';

import { ConfirmationsBanner } from '@/components/agenda/confirmations-banner';
import { LatePaymentsBanner } from '@/components/agenda/late-payments-banner';
import { OnlineRequestsBanner, pendingOnlineRequests } from '@/components/agenda/online-requests';
import { Card, EmptyState, Screen, StatusPill } from '@/components/ui';
import { useStore } from '@/data/store';
import { formatDayTitle, formatTime, startOfDay } from '@/lib/dates';
import { formatBRL } from '@/lib/format';
import { hoursForDay, timeOffOn } from '@/lib/hours';
import { blocksOf, hoursOf, professionalLabel } from '@/lib/team';
import { colors } from '@/theme/colors';
import type { Appointment } from '@/types';

function Stat({ label, value, hint }: { label: string; value: string; hint?: string }) {
  return (
    <Card className="flex-1">
      <Text className="text-xs text-muted">{label}</Text>
      <Text className="mt-1 text-[22px] font-bold text-ink">{value}</Text>
      {hint ? <Text className="mt-0.5 text-[11px] text-muted">{hint}</Text> : null}
    </Card>
  );
}

function greeting(d: Date) {
  const h = d.getHours();
  return h < 12 ? 'Bom dia' : h < 18 ? 'Boa tarde' : 'Boa noite';
}

export default function HojeScreen() {
  const { appointments, clients, professionals, profile, transactions, blocks, businessHours } = useStore();
  // Relógio: "agora" muda a cada minuto (quem está livre, próximo atendimento)
  const [now, setNow] = useState(() => new Date());
  useEffect(() => {
    const t = setInterval(() => setNow(new Date()), 60_000);
    return () => clearInterval(t);
  }, []);

  const dayStart = startOfDay(now).getTime();
  const dayEnd = dayStart + 86_400_000;
  const inToday = (iso: string) => {
    const t = new Date(iso).getTime();
    return t >= dayStart && t < dayEnd;
  };
  const today = appointments
    .filter((a) => inToday(a.startsAt) && a.status !== 'cancelado')
    .sort((a, b) => a.startsAt.localeCompare(b.startsAt));
  const expected = today.reduce((s, a) => s + a.totalPrice, 0);
  const received = transactions
    .filter((t) => t.type === 'receita' && inToday(t.occurredAt))
    .reduce((s, t) => s + t.amount, 0);
  const pending = pendingOnlineRequests(appointments).length;
  const done = today.filter((a) => a.status === 'concluido').length;
  const clientName = (a: Appointment) => clients.find((c) => c.id === a.clientId)?.name ?? 'Cliente';

  // Quem está atendendo e quem está livre agora (com equipe; sem equipe, só a titular)
  const hasTeam = professionals.some((p) => p.isActive);
  const people = [
    { id: undefined as string | undefined, name: professionalLabel(undefined, professionals, profile.ownerName), color: colors.primary },
    ...(hasTeam ? professionals.filter((p) => p.isActive).map((p) => ({ id: p.id as string | undefined, name: p.name, color: p.color })) : []),
  ];
  const nowMs = now.getTime();
  const status = people.map((p) => {
    const mine = today.filter((a) => (a.professionalId ?? undefined) === p.id);
    const current = mine.find((a) => new Date(a.startsAt).getTime() <= nowMs && new Date(a.endsAt).getTime() > nowMs);
    const next = mine.find((a) => new Date(a.startsAt).getTime() > nowMs);
    const hours = hoursForDay(now, hoursOf(p.id, professionals, businessHours));
    const off = timeOffOn(now, blocksOf(blocks, p.id));
    const text = current
      ? `Atendendo ${clientName(current)} até ${formatTime(current.endsAt)}`
      : off
        ? (off.reason ?? 'Folga hoje')
        : !hours.isOpen
          ? 'Não trabalha hoje'
          : next
            ? `Livre agora · próximo às ${formatTime(next.startsAt)}`
            : 'Livre agora · sem mais atendimentos hoje';
    return { ...p, text, busy: !!current, away: !current && (!!off || !hours.isOpen) };
  });

  return (
    <Screen>
      <ScrollView contentContainerStyle={{ padding: 24, paddingBottom: 40 }}>
        <Text className="text-[13px] text-muted">{formatDayTitle(now)}</Text>
        <Text className="mb-4 text-[26px] font-bold text-ink">
          {greeting(now)}
          {profile.ownerName ? `, ${profile.ownerName.split(' ')[0]}` : ''}
        </Text>

        <View className="mb-2 flex-row gap-3">
          <Stat label="Atendimentos hoje" value={String(today.length)} hint={done ? `${done} concluídos` : undefined} />
          <Stat label="Previsto hoje" value={formatBRL(expected)} />
          <Stat label="Recebido hoje" value={formatBRL(received)} />
          <Stat label="Pedidos pelo link" value={String(pending)} hint={pending ? 'aguardando sua resposta' : undefined} />
        </View>

        <View className="-mx-4">
          <OnlineRequestsBanner />
          <ConfirmationsBanner />
          <LatePaymentsBanner />
        </View>

        <View className="mt-4 flex-row items-start gap-5">
          <View style={{ flex: 1, minWidth: 0 }}>
            <Text className="mb-2 text-xs font-semibold uppercase tracking-wider text-muted">Atendimentos de hoje</Text>
            {today.length ? (
              <Card className="py-1">
                {today.map((a, i) => {
                  const past = new Date(a.endsAt).getTime() <= nowMs;
                  const pro = professionals.find((p) => p.id === a.professionalId);
                  return (
                    <Pressable
                      key={a.id}
                      accessibilityRole="button"
                      onPress={() => router.push({ pathname: '/agendamento/[id]', params: { id: a.id } })}
                      className={`flex-row items-center py-3 hover:bg-bg ${i ? 'border-t border-line' : ''} ${past ? 'opacity-60' : ''}`}>
                      <Text style={{ width: 96 }} className="text-[14px] font-semibold text-ink">
                        {formatTime(a.startsAt)} – {formatTime(a.endsAt)}
                      </Text>
                      <View className="flex-1 pr-3">
                        <Text numberOfLines={1} className="text-[14px] font-medium text-ink">
                          {clientName(a)}
                        </Text>
                        <Text numberOfLines={1} className="text-[12px] text-muted">
                          {a.services.map((s) => s.name).join(' + ')}
                          {hasTeam ? ` · com ${pro ? pro.name : professionalLabel(undefined, professionals, profile.ownerName)}` : ''}
                        </Text>
                      </View>
                      <Text className="mr-3 text-[13px] text-ink">{formatBRL(a.totalPrice)}</Text>
                      <StatusPill status={a.status} />
                    </Pressable>
                  );
                })}
              </Card>
            ) : (
              <Card>
                <EmptyState
                  icon="sunny-outline"
                  text="Nenhum atendimento hoje"
                  actionLabel="+ Novo agendamento"
                  onAction={() => router.push('/agendamento/novo')}
                />
              </Card>
            )}
          </View>

          <View style={{ width: 340 }}>
            <Text className="mb-2 text-xs font-semibold uppercase tracking-wider text-muted">
              {hasTeam ? 'Equipe agora' : 'Agora'}
            </Text>
            <Card className="py-1">
              {status.map((p, i) => (
                <View key={p.id ?? 'titular'} className={`flex-row items-center py-3 ${i ? 'border-t border-line' : ''}`}>
                  <View className="mr-3 h-2.5 w-2.5 rounded-full" style={{ backgroundColor: p.color }} />
                  <View className="flex-1">
                    <Text className="text-[14px] font-semibold text-ink">{p.name}</Text>
                    <Text className={`text-[12px] ${p.busy ? 'text-primary-dark' : 'text-muted'}`}>{p.text}</Text>
                  </View>
                  <Ionicons
                    name={p.busy ? 'cut-outline' : p.away ? 'moon-outline' : 'checkmark-circle-outline'}
                    size={18}
                    color={p.busy ? colors.primaryDark : colors.muted}
                  />
                </View>
              ))}
            </Card>
            <Pressable
              accessibilityRole="link"
              onPress={() => router.navigate('/')}
              className="mt-3 flex-row items-center justify-center rounded-xl border border-line bg-surface py-2.5 hover:bg-bg active:opacity-70">
              <Ionicons name="calendar-outline" size={16} color={colors.ink} />
              <Text className="ml-2 text-[14px] font-semibold text-ink">Abrir a agenda do dia</Text>
            </Pressable>
          </View>
        </View>
      </ScrollView>
    </Screen>
  );
}
