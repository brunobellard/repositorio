// Fila de confirmações: os atendimentos de um dia que precisam de confirmação pelo WhatsApp,
// o que já foi enviado (guardado no aparelho) e o lembrete diário (ligado e horário).
import AsyncStorage from '@react-native-async-storage/async-storage';
import { useEffect, useState } from 'react';

import { addDays, isSameDay, startOfDay } from '@/lib/dates';
import type { Appointment } from '@/types';

export interface ConfirmReminderSettings {
  enabled: boolean;
  /** Horário do aviso, 'HH:mm' */
  time: string;
}

export const DEFAULT_REMINDER: ConfirmReminderSettings = { enabled: false, time: '18:00' };
export const REMINDER_TIMES = ['08:00', '12:00', '18:00', '20:00'];

const settingsKey = (userId: string) => `bellaflow:confirm-reminder:${userId}`;
const sentKey = (userId: string) => `bellaflow:confirm-sent:${userId}`;

/**
 * Atendimentos do dia, pendentes ou confirmados, em ordem de horário. Pedidos feitos pelo link que
 * ainda esperam a profissional aceitar ficam de fora (eles aparecem na faixa de pedidos da Agenda).
 */
export function appointmentsToConfirm(appointments: Appointment[], day: Date): Appointment[] {
  return appointments
    .filter((a) => (a.status === 'pendente' || a.status === 'confirmado') && isSameDay(new Date(a.startsAt), day))
    .filter((a) => !(a.source === 'online' && a.status === 'pendente'))
    .sort((a, b) => a.startsAt.localeCompare(b.startsAt));
}

/** Quantos do dia ainda estão pendentes (a cliente não confirmou). */
export function pendingCount(appointments: Appointment[], day: Date): number {
  return appointmentsToConfirm(appointments, day).filter((a) => a.status === 'pendente').length;
}

export const tomorrow = () => addDays(startOfDay(new Date()), 1);

export async function loadReminderSettings(userId: string): Promise<ConfirmReminderSettings> {
  try {
    const raw = await AsyncStorage.getItem(settingsKey(userId));
    return raw ? { ...DEFAULT_REMINDER, ...JSON.parse(raw) } : DEFAULT_REMINDER;
  } catch {
    return DEFAULT_REMINDER;
  }
}

// Avisa quem está usando as escolhas (a tela de confirmações e o agendador dos avisos)
const listeners = new Set<(userId: string, s: ConfirmReminderSettings) => void>();

export async function saveReminderSettings(userId: string, s: ConfirmReminderSettings): Promise<void> {
  await AsyncStorage.setItem(settingsKey(userId), JSON.stringify(s)).catch(() => {});
  listeners.forEach((fn) => fn(userId, s));
}

/** Escolhas do lembrete diário (null enquanto carrega do aparelho). */
export function useReminderSettings(userId: string | undefined): ConfirmReminderSettings | null {
  const [settings, setSettings] = useState<{ userId: string; value: ConfirmReminderSettings } | null>(null);
  useEffect(() => {
    if (!userId) return;
    let alive = true;
    loadReminderSettings(userId).then((value) => alive && setSettings({ userId, value }));
    const fn = (id: string, value: ConfirmReminderSettings) => id === userId && setSettings({ userId, value });
    listeners.add(fn);
    return () => {
      alive = false;
      listeners.delete(fn);
    };
  }, [userId]);
  return settings && settings.userId === userId ? settings.value : null;
}

/** Agendamentos para os quais a mensagem de confirmação já foi aberta no WhatsApp (id -> quando). */
export async function loadSent(userId: string): Promise<Record<string, string>> {
  try {
    const raw = await AsyncStorage.getItem(sentKey(userId));
    return raw ? JSON.parse(raw) : {};
  } catch {
    return {};
  }
}

export async function markSent(userId: string, appointmentId: string): Promise<Record<string, string>> {
  const all = await loadSent(userId);
  // Guarda só a última semana: a lista não cresce para sempre
  const cutoff = addDays(new Date(), -7).toISOString();
  const kept = Object.fromEntries(Object.entries(all).filter(([, at]) => at >= cutoff));
  kept[appointmentId] = new Date().toISOString();
  await AsyncStorage.setItem(sentKey(userId), JSON.stringify(kept)).catch(() => {});
  return kept;
}
