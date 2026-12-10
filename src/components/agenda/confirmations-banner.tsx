// Faixa na Agenda: "N clientes de amanhã para confirmar" (as que ainda não receberam a mensagem).
import Ionicons from '@expo/vector-icons/Ionicons';
import { router, useFocusEffect } from 'expo-router';
import { useCallback, useState } from 'react';
import { Pressable, Text } from 'react-native';

import { useStore } from '@/data/store';
import { appointmentsToConfirm, loadSent, tomorrow } from '@/lib/confirmations';
import { colors } from '@/theme/colors';

export function ConfirmationsBanner() {
  const { appointments, profile } = useStore();
  const [sent, setSent] = useState<Record<string, string> | null>(null);
  // Volta da fila: relê o que já foi enviado
  useFocusEffect(
    useCallback(() => {
      if (profile.id) loadSent(profile.id).then(setSent);
    }, [profile.id]),
  );
  if (!sent) return null;
  const n = appointmentsToConfirm(appointments, tomorrow()).filter((a) => a.status === 'pendente' && !sent[a.id]).length;
  if (!n) return null;

  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={`${n} ${n === 1 ? 'cliente' : 'clientes'} de amanhã para confirmar. Toque para enviar.`}
      onPress={() => router.push('/confirmacoes')}
      className="mx-4 mt-3 flex-row items-center rounded-card border border-line bg-surface px-4 py-3 active:opacity-70">
      <Ionicons name="logo-whatsapp" size={18} color="#1C7A4B" />
      <Text className="ml-2 flex-1 text-[14px] font-semibold text-ink">
        {n} {n === 1 ? 'cliente de amanhã para confirmar' : 'clientes de amanhã para confirmar'}
      </Text>
      <Ionicons name="chevron-forward" size={16} color={colors.muted} />
    </Pressable>
  );
}
