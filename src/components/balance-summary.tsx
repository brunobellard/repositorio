// Financeiro: quanto as clientes devem e quanto têm de crédito, com a lista de quem.
import Ionicons from '@expo/vector-icons/Ionicons';
import { router } from 'expo-router';
import { useState } from 'react';
import { Pressable, ScrollView, Text, View } from 'react-native';

import { Sheet } from '@/components/sheet';
import { useStore } from '@/data/store';
import { balancesByClient, balanceTotals } from '@/lib/balance';
import { formatBRL } from '@/lib/format';
import { colors } from '@/theme/colors';

export function BalanceSummary() {
  const { balanceEntries, clients } = useStore();
  const [open, setOpen] = useState(false);
  const { toReceive, credits } = balanceTotals(balanceEntries);
  if (!toReceive && !credits) return null;

  const rows = [...balancesByClient(balanceEntries).entries()]
    .map(([clientId, value]) => ({ clientId, value, name: clients.find((c) => c.id === clientId)?.name ?? 'Cliente' }))
    // Quem deve primeiro (maior dívida no topo), depois quem tem crédito
    .sort((a, b) => a.value - b.value);

  return (
    <>
      <Pressable
        accessibilityRole="button"
        accessibilityLabel={`A receber de clientes ${formatBRL(toReceive)}, créditos de clientes ${formatBRL(credits)}. Toque para ver quem.`}
        onPress={() => setOpen(true)}
        className="mb-1 mt-3 flex-row items-center rounded-card border border-line bg-surface px-4 py-3 active:opacity-70">
        <View className="flex-1">
          <Text className="text-xs text-muted">A receber de clientes</Text>
          <Text className="text-[17px] font-semibold text-[#8A6420]">{formatBRL(toReceive)}</Text>
        </View>
        <View className="flex-1">
          <Text className="text-xs text-muted">Créditos de clientes</Text>
          <Text className="text-[17px] font-semibold text-[#1C7A4B]">{formatBRL(credits)}</Text>
        </View>
        <Ionicons name="chevron-forward" size={16} color={colors.muted} />
      </Pressable>

      <Sheet
        visible={open}
        onClose={() => setOpen(false)}
        title="Saldo das clientes"
        subtitle="Quem deve e quem tem crédito. Toque para abrir a ficha e registrar um pagamento.">
        <ScrollView style={{ maxHeight: 420 }}>
          {rows.map((r) => (
            <Pressable
              key={r.clientId}
              accessibilityRole="button"
              onPress={() => {
                setOpen(false);
                router.push(`/clientes/${r.clientId}`);
              }}
              className="flex-row items-center border-b border-line py-3 active:opacity-60">
              <Text className="flex-1 text-[15px] text-ink" numberOfLines={1}>
                {r.name}
              </Text>
              <Text className={`text-[15px] font-semibold ${r.value < 0 ? 'text-[#8A6420]' : 'text-[#1C7A4B]'}`}>
                {r.value < 0 ? `Deve ${formatBRL(-r.value)}` : `${formatBRL(r.value)} de crédito`}
              </Text>
            </Pressable>
          ))}
        </ScrollView>
      </Sheet>
    </>
  );
}
