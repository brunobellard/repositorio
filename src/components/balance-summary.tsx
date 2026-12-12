// Financeiro: quanto as clientes devem e quanto têm de crédito.
// A lista "A receber" separa atrasados, esta semana, mais adiante e sem data.
import Ionicons from '@expo/vector-icons/Ionicons';
import { router, useLocalSearchParams } from 'expo-router';
import { useState } from 'react';
import { Pressable, ScrollView, Text, View } from 'react-native';

import { Sheet } from '@/components/sheet';
import { useStore } from '@/data/store';
import { allOpenItems, balancesByClient, balanceTotals, dueGroup, dueToDate, type DueGroup, type OpenItem } from '@/lib/balance';
import { formatDateShort, startOfDay } from '@/lib/dates';
import { formatBRL } from '@/lib/format';
import { colors } from '@/theme/colors';

const GROUPS: { key: DueGroup; label: string }[] = [
  { key: 'atrasado', label: 'Atrasados' },
  { key: 'semana', label: 'Esta semana' },
  { key: 'adiante', label: 'Mais adiante' },
  { key: 'sem_data', label: 'Sem data prevista' },
];

export function BalanceSummary() {
  const { balanceEntries, clients, packages, appointments } = useStore();
  const [openState, setOpen] = useState(false);
  // Vindo do aviso de atrasados na Agenda: abre a lista direto
  const { receber } = useLocalSearchParams<{ receber?: string }>();
  // Cada toque no aviso manda um valor novo; fechada a lista, aquele valor não reabre
  const [dismissed, setDismissed] = useState<string | undefined>();
  const open = openState || (!!receber && receber !== dismissed);
  function close() {
    setOpen(false);
    setDismissed(receber);
  }
  const { toReceive, credits } = balanceTotals(balanceEntries);
  if (!toReceive && !credits) return null;

  const today = startOfDay(new Date());
  const items = allOpenItems(balanceEntries).sort((a, b) =>
    (a.dueDate ?? '9999').localeCompare(b.dueDate ?? '9999'),
  );
  const lateTotal = items.filter((i) => dueGroup(i.dueDate, today) === 'atrasado').reduce((t, i) => t + i.open, 0);
  const creditRows = [...balancesByClient(balanceEntries).entries()]
    .filter(([, v]) => v > 0)
    .map(([clientId, value]) => ({ clientId, value, name: nameOf(clientId) }))
    .sort((a, b) => b.value - a.value);

  function nameOf(clientId: string) {
    return clients.find((c) => c.id === clientId)?.name ?? 'Cliente';
  }

  function sourceOf(i: OpenItem) {
    const e = i.entry;
    if (!e) return 'Crédito desfeito';
    if (e.clientPackageId) return packages.find((p) => p.id === e.clientPackageId)?.name ?? 'Pacote';
    const appt = e.appointmentId ? appointments.find((a) => a.id === e.appointmentId) : undefined;
    return appt ? `Atendimento de ${formatDateShort(appt.startsAt)}` : 'Ficou devendo';
  }

  function openClient(clientId: string) {
    close();
    router.push(`/clientes/${clientId}`);
  }

  return (
    <>
      <Pressable
        accessibilityRole="button"
        accessibilityLabel={`A receber de clientes ${formatBRL(toReceive)}, créditos de clientes ${formatBRL(credits)}. Toque para ver quem.`}
        onPress={() => setOpen(true)}
        className="mb-1 mt-3 rounded-card border border-line bg-surface px-4 py-3 active:opacity-70">
        <View className="flex-row items-center">
          <View className="flex-1">
            <Text className="text-xs text-muted">A receber de clientes</Text>
            <Text className="text-[17px] font-semibold text-[#8A6420]">{formatBRL(toReceive)}</Text>
          </View>
          <View className="flex-1">
            <Text className="text-xs text-muted">Créditos de clientes</Text>
            <Text className="text-[17px] font-semibold text-[#1C7A4B]">{formatBRL(credits)}</Text>
          </View>
          <Ionicons name="chevron-forward" size={16} color={colors.muted} />
        </View>
        {lateTotal > 0 ? (
          <Text className="mt-1 text-[13px] font-semibold text-[#B2474F]">{formatBRL(lateTotal)} atrasado</Text>
        ) : null}
      </Pressable>

      <Sheet
        visible={open}
        onClose={close}
        title="A receber"
        subtitle="Toque para abrir a ficha da cliente e registrar o pagamento.">
        <ScrollView style={{ maxHeight: 460 }}>
          {GROUPS.map((g) => {
            const list = items.filter((i) => dueGroup(i.dueDate, today) === g.key);
            if (!list.length) return null;
            const late = g.key === 'atrasado';
            return (
              <View key={g.key} className="mb-2">
                <View className="flex-row justify-between pb-1 pt-2">
                  <Text className={`text-xs font-semibold uppercase tracking-wider ${late ? 'text-[#B2474F]' : 'text-muted'}`}>
                    {g.label}
                  </Text>
                  <Text className={`text-xs font-semibold ${late ? 'text-[#B2474F]' : 'text-muted'}`}>
                    {formatBRL(list.reduce((t, i) => t + i.open, 0))}
                  </Text>
                </View>
                {list.map((i) => (
                  <Pressable
                    key={i.entry?.id ?? `ajuste-${i.clientId}`}
                    accessibilityRole="button"
                    onPress={() => openClient(i.clientId)}
                    className="flex-row items-center border-b border-line py-2.5 active:opacity-60">
                    <View className="flex-1">
                      <Text className="text-[15px] text-ink" numberOfLines={1}>
                        {nameOf(i.clientId)}
                      </Text>
                      <Text className="text-xs text-muted" numberOfLines={1}>
                        {i.dueDate ? `${late ? 'Desde' : 'Em'} ${formatDateShort(dueToDate(i.dueDate))} · ` : ''}
                        {sourceOf(i)}
                      </Text>
                    </View>
                    <Text className={`text-[15px] font-semibold ${late ? 'text-[#B2474F]' : 'text-[#8A6420]'}`}>
                      {formatBRL(i.open)}
                    </Text>
                  </Pressable>
                ))}
              </View>
            );
          })}

          {creditRows.length ? (
            <View className="mb-2">
              <Text className="pb-1 pt-2 text-xs font-semibold uppercase tracking-wider text-muted">Com crédito</Text>
              {creditRows.map((r) => (
                <Pressable
                  key={r.clientId}
                  accessibilityRole="button"
                  onPress={() => openClient(r.clientId)}
                  className="flex-row items-center border-b border-line py-2.5 active:opacity-60">
                  <Text className="flex-1 text-[15px] text-ink" numberOfLines={1}>
                    {r.name}
                  </Text>
                  <Text className="text-[15px] font-semibold text-[#1C7A4B]">{formatBRL(r.value)} de crédito</Text>
                </Pressable>
              ))}
            </View>
          ) : null}
        </ScrollView>
      </Sheet>
    </>
  );
}
