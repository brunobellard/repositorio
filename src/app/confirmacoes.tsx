// Fila de confirmações: as clientes de amanhã (ou de hoje), uma embaixo da outra, com um toque
// para abrir a mensagem de confirmação no WhatsApp. O link da mensagem deixa a cliente confirmar
// ou cancelar sozinha; quem já confirmou aparece marcado. No celular, um aviso diário lembra de
// abrir esta tela no horário escolhido.
import Ionicons from '@expo/vector-icons/Ionicons';
import { router, useLocalSearchParams } from 'expo-router';
import { useEffect, useState } from 'react';
import { Platform, Pressable, ScrollView, Text, View } from 'react-native';

import { Avatar, Card, Chip, SectionLabel, StatusPill, Toggle } from '@/components/ui';
import { useStore } from '@/data/store';
import { track } from '@/lib/analytics';
import {
  appointmentsToConfirm,
  DEFAULT_REMINDER,
  loadSent,
  markSent,
  REMINDER_TIMES,
  saveReminderSettings,
  useReminderSettings,
} from '@/lib/confirmations';
import { notify } from '@/lib/confirm';
import { addDays, formatDateShort, formatTime, isSameDay, startOfDay } from '@/lib/dates';
import { WEEKDAYS_LONG } from '@/lib/hours';
import { askReminderPermission } from '@/services/confirm-reminders';
import { sendWhatsApp } from '@/services/messaging';
import { colors } from '@/theme/colors';

function parseDay(iso?: string): Date | null {
  const m = iso?.match(/^(\d{4})-(\d{2})-(\d{2})$/);
  return m ? new Date(Number(m[1]), Number(m[2]) - 1, Number(m[3])) : null;
}

export default function Confirmacoes() {
  const { dia } = useLocalSearchParams<{ dia?: string }>();
  const { appointments, clients, templates, profile, packages } = useStore();
  const today = startOfDay(new Date());
  const [day, setDay] = useState(() => parseDay(dia) ?? addDays(today, 1));
  const [sent, setSent] = useState<Record<string, string>>({});
  const reminder = useReminderSettings(profile.id) ?? DEFAULT_REMINDER;

  useEffect(() => {
    if (profile.id) loadSent(profile.id).then(setSent);
  }, [profile.id]);

  const list = appointmentsToConfirm(appointments, day);
  const pending = list.filter((a) => a.status === 'pendente');
  const done = pending.filter((a) => sent[a.id]).length;
  const tpl = templates.find((t) => t.channel === 'whatsapp' && t.kind === 'confirmacao');
  const isTomorrow = isSameDay(day, addDays(today, 1));
  const dayLabel = isSameDay(day, today) ? 'hoje' : isTomorrow ? 'amanhã' : formatDateShort(day);

  async function send(id: string) {
    const appt = appointments.find((a) => a.id === id);
    const client = clients.find((c) => c.id === appt?.clientId);
    if (!appt || !client || !tpl) return;
    try {
      await sendWhatsApp(tpl, appt, client, profile, packages);
      setSent(await markSent(profile.id, id));
      track('confirmation_queue_sent', { status: appt.status });
    } catch (e) {
      notify('Não foi possível abrir o WhatsApp', e instanceof Error ? e.message : undefined);
    }
  }

  async function setReminder(patch: Partial<typeof reminder>) {
    const next = { ...reminder, ...patch };
    if (patch.enabled) {
      const ok = await askReminderPermission();
      if (!ok) {
        notify(
          'Avisos desligados',
          'Permita as notificações do Bellaflow nos ajustes do celular para receber o lembrete.',
          'info',
        );
        return;
      }
    }
    await saveReminderSettings(profile.id, next);
    track('confirmation_reminder_changed', { enabled: next.enabled, time: next.time });
  }

  return (
    <ScrollView className="flex-1 bg-bg" contentContainerStyle={{ padding: 20, paddingBottom: 40 }}>
      <View className="flex-row flex-wrap">
        <Chip label="Hoje" selected={isSameDay(day, today)} onPress={() => setDay(today)} />
        <Chip label="Amanhã" selected={isTomorrow} onPress={() => setDay(addDays(today, 1))} />
      </View>

      <Text className="mt-1 text-[13px] leading-5 text-muted">
        {list.length
          ? `${WEEKDAYS_LONG[day.getDay()]}, ${formatDateShort(day)}: ${list.length} ${list.length === 1 ? 'atendimento' : 'atendimentos'}. ` +
            (pending.length
              ? `${done} de ${pending.length} ${pending.length === 1 ? 'confirmação enviada' : 'confirmações enviadas'}. Toque em Enviar: o WhatsApp abre com a mensagem pronta e o link para a cliente confirmar.`
              : 'Todas já confirmaram.')
          : `Nenhum atendimento para ${dayLabel}.`}
      </Text>

      <View className="mt-3">
        {list.map((a) => {
          const client = clients.find((c) => c.id === a.clientId);
          const wasSent = !!sent[a.id];
          const canSend = !!client?.whatsapp && !!tpl;
          return (
            <Card key={a.id} className="mb-2">
              <View className="flex-row items-center">
                <Pressable
                  accessibilityRole="button"
                  accessibilityLabel={`Abrir atendimento de ${client?.name ?? 'cliente'}`}
                  onPress={() => router.push(`/agendamento/${a.id}`)}
                  className="flex-1 flex-row items-center">
                  <Avatar name={client?.name ?? '?'} size={36} />
                  <View className="ml-3 flex-1">
                    <Text className="text-[15px] font-semibold text-ink" numberOfLines={1}>
                      {client?.name ?? 'Cliente'}
                    </Text>
                    <Text className="text-[13px] text-muted" numberOfLines={1}>
                      {formatTime(new Date(a.startsAt))} · {a.services.map((s) => s.name).join(' + ')}
                    </Text>
                    <View className="mt-1">
                      <StatusPill status={a.status} />
                    </View>
                  </View>
                </Pressable>
                {a.status === 'confirmado' ? (
                  <Ionicons name="checkmark-circle" size={26} color="#1C7A4B" accessibilityLabel="Confirmado" />
                ) : (
                  <Pressable
                    accessibilityRole="button"
                    accessibilityLabel={`${wasSent ? 'Reenviar' : 'Enviar'} confirmação para ${client?.name ?? 'cliente'}`}
                    disabled={!canSend}
                    onPress={() => send(a.id)}
                    className={`ml-2 flex-row items-center rounded-full px-4 py-2 ${
                      wasSent ? 'border border-line bg-surface' : 'bg-[#1C7A4B]'
                    } ${canSend ? 'active:opacity-80' : 'opacity-40'}`}>
                    <Ionicons
                      name={wasSent ? 'checkmark' : 'logo-whatsapp'}
                      size={16}
                      color={wasSent ? colors.ink : '#fff'}
                    />
                    <Text className={`ml-1.5 text-[14px] font-semibold ${wasSent ? 'text-ink' : 'text-white'}`}>
                      {!client?.whatsapp ? 'Sem WhatsApp' : wasSent ? 'Reenviar' : 'Enviar'}
                    </Text>
                  </Pressable>
                )}
              </View>
            </Card>
          );
        })}
      </View>

      <SectionLabel>Lembrete diário</SectionLabel>
      {Platform.OS === 'web' ? (
        <Text className="text-[13px] leading-5 text-muted">
          No app do celular, o Bellaflow avisa todo dia, no horário que você escolher, quantas clientes de amanhã ainda
          não confirmaram.
        </Text>
      ) : (
        <Card>
          <View className="flex-row items-center">
            <View className="flex-1 pr-3">
              <Text className="text-[15px] font-semibold text-ink">Avisar para confirmar</Text>
              <Text className="text-[13px] leading-5 text-muted">
                Todo dia, se alguma cliente de amanhã ainda não confirmou, o celular avisa. Tocando no aviso, esta
                tela abre.
              </Text>
            </View>
            <Toggle
              value={reminder.enabled}
              onChange={(v) => setReminder({ enabled: v })}
              label="Avisar para confirmar os atendimentos de amanhã"
            />
          </View>
          {reminder.enabled ? (
            <View className="mt-3 flex-row flex-wrap">
              {REMINDER_TIMES.map((t) => (
                <Chip key={t} label={t} selected={reminder.time === t} onPress={() => setReminder({ time: t })} />
              ))}
            </View>
          ) : null}
        </Card>
      )}
    </ScrollView>
  );
}
