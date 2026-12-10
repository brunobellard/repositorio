// Lembrete diário para confirmar os atendimentos do dia seguinte.
//
// É uma notificação local, agendada no próprio aparelho (não precisa de servidor nem de internet):
// para cada um dos próximos 7 dias em que houver cliente pendente no dia seguinte, o aviso é
// marcado para o horário escolhido. A lista é refeita sempre que a agenda muda.
// Tocar no aviso abre a fila de confirmações (/confirmacoes).
import * as Notifications from 'expo-notifications';
import { AndroidImportance } from 'expo-notifications';
import { useEffect } from 'react';
import { Platform } from 'react-native';

import { pendingCount, type ConfirmReminderSettings } from '@/lib/confirmations';
import { addDays, atMinutes, hmToMinutes, startOfDay } from '@/lib/dates';
import type { Appointment } from '@/types';

export const REMINDER_CHANNEL = 'lembretes';
const ID_PREFIX = 'confirmar-';
const DAYS_AHEAD = 7;

/** Dados que acompanham o aviso (o toque abre a fila) */
export interface ConfirmReminderData {
  type: 'confirm_queue';
  /** Dia dos atendimentos a confirmar, 'YYYY-MM-DD' */
  date: string;
}

const isoDay = (d: Date) =>
  `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;

/** Avisos a marcar: dia/horário do aviso e quantas clientes pendentes no dia seguinte. */
export function planReminders(
  appointments: Appointment[],
  settings: ConfirmReminderSettings,
  now = new Date(),
): { at: Date; day: Date; count: number }[] {
  if (!settings.enabled) return [];
  const minutes = hmToMinutes(settings.time);
  const out: { at: Date; day: Date; count: number }[] = [];
  for (let i = 0; i < DAYS_AHEAD; i++) {
    const at = atMinutes(addDays(startOfDay(now), i), minutes);
    if (at <= now) continue;
    const day = addDays(startOfDay(now), i + 1);
    const count = pendingCount(appointments, day);
    if (count > 0) out.push({ at, day, count });
  }
  return out;
}

/** Apaga os avisos marcados antes e marca de novo. No navegador não há aviso local. */
export async function rescheduleConfirmReminders(appointments: Appointment[], settings: ConfirmReminderSettings) {
  if (Platform.OS === 'web') return;
  try {
    const scheduled = await Notifications.getAllScheduledNotificationsAsync();
    await Promise.all(
      scheduled
        .filter((n) => n.identifier.startsWith(ID_PREFIX))
        .map((n) => Notifications.cancelScheduledNotificationAsync(n.identifier)),
    );
    const plan = planReminders(appointments, settings);
    if (!plan.length) return;
    // Canal próprio (o de agendamentos online só existe para quem ativou o push)
    if (Platform.OS === 'android') {
      await Notifications.setNotificationChannelAsync(REMINDER_CHANNEL, {
        name: 'Lembretes de confirmação',
        importance: AndroidImportance.DEFAULT,
      });
    }
    for (const r of plan) {
      const data: ConfirmReminderData = { type: 'confirm_queue', date: isoDay(r.day) };
      await Notifications.scheduleNotificationAsync({
        identifier: `${ID_PREFIX}${data.date}`,
        content: {
          title: 'Confirmações de amanhã',
          body:
            r.count === 1
              ? '1 cliente ainda não confirmou o horário de amanhã. Toque para enviar a confirmação.'
              : `${r.count} clientes ainda não confirmaram o horário de amanhã. Toque para enviar as confirmações.`,
          data: { ...data },
        },
        trigger: { type: Notifications.SchedulableTriggerInputTypes.DATE, date: r.at, channelId: REMINDER_CHANNEL },
      });
    }
  } catch (e) {
    // Sem permissão ou módulo indisponível (ex: Expo Go): a fila continua funcionando pelo app
    console.warn('[lembrete] não foi possível agendar', e);
  }
}

/** Mantém os avisos em dia com a agenda e com o que a profissional escolheu. */
export function useConfirmReminders(appointments: Appointment[], settings: ConfirmReminderSettings | null) {
  // Só refaz quando muda o que importa: quantas pendentes por dia e o horário escolhido
  const key = settings
    ? JSON.stringify([settings, planReminders(appointments, settings).map((r) => [r.at.getTime(), r.count])])
    : '';
  useEffect(() => {
    if (!settings) return;
    rescheduleConfirmReminders(appointments, settings);
    // eslint-disable-next-line react-hooks/exhaustive-deps -- a chave resume agenda e escolhas
  }, [key]);
}

/** Pede permissão para avisos. Devolve se ficou permitido. */
export async function askReminderPermission(): Promise<boolean> {
  if (Platform.OS === 'web') return false;
  try {
    const current = await Notifications.getPermissionsAsync();
    if (current.granted) return true;
    const asked = await Notifications.requestPermissionsAsync();
    return asked.granted;
  } catch {
    return false;
  }
}
