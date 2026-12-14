// Computador, Agenda: resumo do atendimento num painel ao lado, sem sair da agenda. Esc fecha.
import Ionicons from '@expo/vector-icons/Ionicons';
import { router } from 'expo-router';
import { useEffect } from 'react';
import { Linking, Pressable, ScrollView, Text, View } from 'react-native';

import { StatusPill } from '@/components/ui';
import { useStore } from '@/data/store';
import { formatDayTitle, formatTime } from '@/lib/dates';
import { formatBRL, formatPhone } from '@/lib/format';
import { amountDue } from '@/lib/packages';
import { professionalLabel } from '@/lib/team';
import { colors, paymentLabels } from '@/theme/colors';

export const PANEL_WIDTH = 340;

function Action({
  icon,
  label,
  onPress,
  primary,
  danger,
}: {
  icon: string;
  label: string;
  onPress: () => void;
  primary?: boolean;
  danger?: boolean;
}) {
  return (
    <Pressable
      accessibilityRole="button"
      onPress={onPress}
      style={primary ? { backgroundColor: colors.primary } : undefined}
      className={`mb-2 flex-row items-center justify-center rounded-xl px-3 py-2.5 active:opacity-70 ${
        primary ? '' : 'border border-line bg-surface hover:bg-bg'
      }`}>
      <Ionicons name={icon as never} size={16} color={primary ? '#fff' : danger ? '#B2474F' : colors.ink} />
      <Text
        style={danger ? { color: '#B2474F' } : undefined}
        className={`ml-2 text-[14px] font-semibold ${primary ? 'text-white' : 'text-ink'}`}>
        {label}
      </Text>
    </Pressable>
  );
}

/** fill: ocupa a coluna da direita da Agenda (Dia e Mês), em vez da faixa fixa de 340 px */
export function AppointmentPanel({ id, onClose, fill }: { id: string; onClose: () => void; fill?: boolean }) {
  const { appointments, clients, professionals, profile, transactions, packages } = useStore();
  const a = appointments.find((x) => x.id === id);

  useEffect(() => {
    if (typeof document === 'undefined') return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    document.addEventListener('keydown', onKey);
    return () => document.removeEventListener('keydown', onKey);
  }, [onClose]);

  if (!a) return null;
  const client = clients.find((c) => c.id === a.clientId);
  const pro = professionals.find((p) => p.id === a.professionalId);
  const hasTeam = professionals.some((p) => p.isActive) || !!pro;
  const digits = (client?.whatsapp ?? '').replace(/\D/g, '');
  const start = new Date(a.startsAt);
  const open = a.status === 'pendente' || a.status === 'confirmado';
  // Situação do pagamento: recebido (com a forma), a receber, ou coberto pelo pacote
  const income = transactions.find((t) => t.type === 'receita' && t.appointmentId === a.id);
  const due = amountDue(a, packages);
  const payment = income
    ? `Recebido ${formatBRL(income.amount)}${income.paymentMethod ? ` · ${paymentLabels[income.paymentMethod]}` : ''}`
    : a.status === 'concluido'
      ? due > 0
        ? 'Concluído sem pagamento registrado'
        : 'Concluído · pago pelo pacote'
      : a.status === 'cancelado'
        ? 'Cancelado'
        : due > 0
          ? `A receber ${formatBRL(due)}`
          : 'Coberto pelo pacote';
  const openDetail = (acao?: 'concluir' | 'cancelar') =>
    router.push({ pathname: '/agendamento/[id]', params: { id: a.id, ...(acao ? { acao } : {}) } });

  return (
    <View
      style={fill ? { flex: 1 } : { width: PANEL_WIDTH, borderLeftWidth: 1, borderLeftColor: colors.line }}
      className={fill ? 'overflow-hidden rounded-card border border-line bg-surface' : 'bg-surface'}>
      <View className="flex-row items-center border-b border-line px-5 py-3">
        <Text className="flex-1 text-[13px] font-semibold uppercase tracking-wider text-muted">Atendimento</Text>
        <Pressable accessibilityRole="button" accessibilityLabel="Fechar (Esc)" onPress={onClose} hitSlop={8} className="p-1">
          <Ionicons name="close" size={20} color={colors.muted} />
        </Pressable>
      </View>
      <ScrollView contentContainerStyle={{ padding: 20 }}>
        <Text className="text-[20px] font-bold text-ink">{client?.name ?? 'Cliente'}</Text>
        {client?.whatsapp ? <Text className="text-[13px] text-muted">{formatPhone(client.whatsapp)}</Text> : null}
        <View className="mt-3 flex-row">
          <StatusPill status={a.status} />
        </View>

        <View className="mt-4 rounded-card border border-line p-4">
          <Text className="text-[14px] font-semibold text-ink">{formatDayTitle(start)}</Text>
          <Text className="text-[14px] text-ink">
            {formatTime(a.startsAt)} – {formatTime(a.endsAt)}
          </Text>
          <Text className="mt-2 text-[14px] text-ink">{a.services.map((s) => s.name).join(' + ')}</Text>
          {hasTeam ? (
            <View className="mt-2 flex-row items-center">
              <View className="mr-1.5 h-2.5 w-2.5 rounded-full" style={{ backgroundColor: pro?.color ?? colors.primary }} />
              <Text className="text-[13px] text-ink">
                Com {pro ? pro.name : professionalLabel(undefined, professionals, profile.ownerName)}
              </Text>
            </View>
          ) : null}
          {a.locationType === 'home_service' && a.serviceAddress ? (
            <Text className="mt-2 text-[13px] text-muted">Em domicílio: {a.serviceAddress}</Text>
          ) : null}
          {a.notes ? <Text className="mt-2 text-[13px] text-muted">Obs.: {a.notes}</Text> : null}
          <Text className="mt-3 text-[16px] font-bold text-ink">{formatBRL(a.totalPrice)}</Text>
          <Text className={`text-[13px] ${income ? 'text-status-confirmado' : 'text-muted'}`}>{payment}</Text>
        </View>

        {/* WhatsApp direto do telefone */}
        {digits ? (
          <Action
            icon="logo-whatsapp"
            label={`WhatsApp · ${formatPhone(client?.whatsapp)}`}
            onPress={() => Linking.openURL(`https://wa.me/${digits.length <= 11 ? `55${digits}` : digits}`)}
          />
        ) : null}

        <View className="mt-2">
          {open ? (
            <>
              <Action primary icon="checkmark-done-outline" label="Concluir e receber" onPress={() => openDetail('concluir')} />
              <Action
                icon="time-outline"
                label="Remarcar"
                onPress={() => router.push({ pathname: '/agendamento/novo', params: { editId: a.id } })}
              />
            </>
          ) : null}
          <Action icon="open-outline" label="Abrir atendimento" onPress={() => openDetail()} />
          {client ? (
            <Action
              icon="person-outline"
              label="Ficha da cliente"
              onPress={() => router.push({ pathname: '/clientes/[id]', params: { id: client.id } })}
            />
          ) : null}
          {open ? <Action danger icon="close-circle-outline" label="Cancelar atendimento" onPress={() => openDetail('cancelar')} /> : null}
        </View>
        <Text className="mt-2 text-center text-[11px] text-muted">Esc fecha o painel</Text>
      </ScrollView>
    </View>
  );
}
