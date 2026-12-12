// Faixa na Agenda: "N pagamentos atrasados" (parcelas e dívidas com a data prevista já passada).
import Ionicons from '@expo/vector-icons/Ionicons';
import { router } from 'expo-router';
import { Pressable, Text } from 'react-native';

import { useStore } from '@/data/store';
import { allOpenItems, dueGroup } from '@/lib/balance';
import { startOfDay } from '@/lib/dates';
import { formatBRL } from '@/lib/format';
import { colors } from '@/theme/colors';

export function LatePaymentsBanner() {
  const { balanceEntries } = useStore();
  const today = startOfDay(new Date());
  const late = allOpenItems(balanceEntries).filter((i) => dueGroup(i.dueDate, today) === 'atrasado');
  if (!late.length) return null;
  const n = late.length;
  const total = late.reduce((t, i) => t + i.open, 0);

  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={`${n} ${n === 1 ? 'pagamento atrasado' : 'pagamentos atrasados'}, ${formatBRL(total)}. Toque para ver.`}
      onPress={() => router.push({ pathname: '/financeiro', params: { receber: String(Date.now()) } })}
      className="mx-4 mt-3 flex-row items-center rounded-card border border-line bg-surface px-4 py-3 active:opacity-70">
      <Ionicons name="alert-circle-outline" size={18} color="#B2474F" />
      <Text className="ml-2 flex-1 text-[14px] font-semibold text-ink">
        {n} {n === 1 ? 'pagamento atrasado' : 'pagamentos atrasados'} · {formatBRL(total)}
      </Text>
      <Ionicons name="chevron-forward" size={16} color={colors.muted} />
    </Pressable>
  );
}
