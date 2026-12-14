// Computador, Financeiro: gráfico do período e tabela de transações com filtro.
import Ionicons from '@expo/vector-icons/Ionicons';
import { useState } from 'react';
import { Pressable, Text, View } from 'react-native';

import { Card, EmptyState } from '@/components/ui';
import { addDays, formatDateShort, formatTime, startOfDay, WEEKDAYS_SHORT } from '@/lib/dates';
import { formatBRL } from '@/lib/format';
import { colors, paymentLabels } from '@/theme/colors';
import type { Transaction } from '@/types';

const GREEN = '#4A7356';
const RED = '#B2474F';
const CHART_HEIGHT = 160;

/** Barras por dia: o que entrou (verde) e o que saiu (vermelho) */
export function FinanceChart({ transactions, from, to }: { transactions: Transaction[]; from: Date; to: Date }) {
  const days: Date[] = [];
  for (let d = startOfDay(from); d < to && days.length < 31; d = addDays(d, 1)) days.push(d);
  if (days.length < 2) return null;
  const totals = days.map((d) => {
    const s = d.getTime();
    const e = addDays(d, 1).getTime();
    const inDay = transactions.filter((t) => {
      const x = new Date(t.occurredAt).getTime();
      return x >= s && x < e;
    });
    return {
      day: d,
      income: inDay.filter((t) => t.type === 'receita').reduce((a, t) => a + t.amount, 0),
      expense: inDay.filter((t) => t.type === 'despesa').reduce((a, t) => a + t.amount, 0),
    };
  });
  const top = Math.max(0, ...totals.map((t) => Math.max(t.income, t.expense)));
  const max = Math.max(1, top);
  const todayMs = startOfDay(new Date()).getTime();
  const few = days.length <= 7;

  return (
    <Card className="mb-4">
      <View className="mb-3 flex-row items-center">
        <Text className="flex-1 text-[14px] font-semibold text-ink">Movimento por dia</Text>
        <View style={{ width: 10, height: 10, borderRadius: 2, backgroundColor: GREEN, marginRight: 6 }} />
        <Text style={{ marginRight: 16 }} className="text-[12px] text-muted">Entradas</Text>
        <View style={{ width: 10, height: 10, borderRadius: 2, backgroundColor: RED, marginRight: 6 }} />
        <Text className="text-[12px] text-muted">Saídas</Text>
      </View>
      <View style={{ height: CHART_HEIGHT }} className="flex-row items-end border-b border-line">
        {totals.map((t) => (
          <View
            key={t.day.toISOString()}
            accessible
            accessibilityLabel={`${formatDateShort(t.day.toISOString())}: entrou ${formatBRL(t.income)}, saiu ${formatBRL(t.expense)}`}
            className="flex-1 flex-row items-end justify-center"
            style={{ height: '100%', gap: 2 }}>
            <View
              style={{
                width: few ? 18 : 6,
                height: t.income ? Math.max(2, (t.income / max) * CHART_HEIGHT) : 0,
                backgroundColor: GREEN,
                borderTopLeftRadius: 3,
                borderTopRightRadius: 3,
                opacity: t.day.getTime() > todayMs ? 0.35 : 1,
              }}
            />
            <View
              style={{
                width: few ? 18 : 6,
                height: t.expense ? Math.max(2, (t.expense / max) * CHART_HEIGHT) : 0,
                backgroundColor: RED,
                borderTopLeftRadius: 3,
                borderTopRightRadius: 3,
              }}
            />
          </View>
        ))}
      </View>
      <View className="mt-1 flex-row">
        {totals.map((t, i) => (
          <Text
            key={t.day.toISOString()}
            className={`flex-1 text-center text-[10px] ${t.day.getTime() === todayMs ? 'font-bold text-ink' : 'text-muted'}`}>
            {few ? `${WEEKDAYS_SHORT[t.day.getDay()]} ${t.day.getDate()}` : i % 3 === 0 || t.day.getTime() === todayMs ? t.day.getDate() : ''}
          </Text>
        ))}
      </View>
      <Text className="mt-2 text-[11px] text-muted">
        {top ? `Maior valor num dia: ${formatBRL(top)}` : 'Nenhuma movimentação no período'}
      </Text>
    </Card>
  );
}

type Kind = 'todas' | 'receita' | 'despesa';

function Head({ children, flex, right }: { children: string; flex: number; right?: boolean }) {
  return (
    <Text style={{ flex }} className={`text-[11px] font-semibold uppercase tracking-wider text-muted ${right ? 'text-right' : ''}`}>
      {children}
    </Text>
  );
}

/** Tabela de transações: data, descrição, cliente, categoria, forma de pagamento e valor */
export function TransactionsTable({
  transactions,
  clientOf,
  onRemoveExpense,
  emptyText,
}: {
  transactions: Transaction[];
  clientOf: (t: Transaction) => string | null;
  onRemoveExpense: (t: Transaction) => void;
  emptyText: string;
}) {
  const [kind, setKind] = useState<Kind>('todas');
  const list = kind === 'todas' ? transactions : transactions.filter((t) => t.type === kind);
  const chip = (k: Kind, label: string) => (
    <Pressable
      key={k}
      accessibilityRole="button"
      accessibilityState={{ selected: kind === k }}
      onPress={() => setKind(k)}
      className={`mr-2 rounded-full border px-3 py-1 ${kind === k ? 'border-primary bg-primary-soft' : 'border-line bg-surface'}`}>
      <Text className={`text-[13px] ${kind === k ? 'font-semibold text-primary-dark' : 'text-ink'}`}>{label}</Text>
    </Pressable>
  );

  return (
    <Card className="mb-4 px-0 py-0">
      <View className="flex-row items-center border-b border-line px-4 py-3">
        <Text style={{ marginRight: 16 }} className="text-[14px] font-semibold text-ink">
          Transações
        </Text>
        {chip('todas', 'Todas')}
        {chip('receita', 'Entradas')}
        {chip('despesa', 'Saídas')}
        <View className="flex-1" />
        <Text className="text-[12px] text-muted">{list.length} no período</Text>
      </View>
      {list.length ? (
        <>
          <View className="flex-row bg-bg px-4 py-2">
            <Head flex={1.1}>Data</Head>
            <Head flex={2.2}>Descrição</Head>
            <Head flex={1.4}>Cliente</Head>
            <Head flex={1.2}>Categoria</Head>
            <Head flex={1.1}>Forma</Head>
            <Head flex={1.2} right>
              Valor
            </Head>
            <View style={{ width: 32 }} />
          </View>
          {list.map((t, i) => {
            const income = t.type === 'receita';
            return (
              <View key={t.id} className={`flex-row items-center px-4 py-2.5 hover:bg-bg ${i ? 'border-t border-line' : ''}`}>
                <Text style={{ flex: 1.1 }} className="text-[13px] text-muted">
                  {formatDateShort(t.occurredAt)} {formatTime(t.occurredAt)}
                </Text>
                <Text style={{ flex: 2.2 }} numberOfLines={1} className="pr-2 text-[13px] font-medium text-ink">
                  {t.description || t.category}
                </Text>
                <Text style={{ flex: 1.4 }} numberOfLines={1} className="pr-2 text-[13px] text-ink">
                  {clientOf(t) ?? '—'}
                </Text>
                <Text style={{ flex: 1.2 }} numberOfLines={1} className="pr-2 text-[13px] text-muted">
                  {t.category}
                </Text>
                <Text style={{ flex: 1.1 }} numberOfLines={1} className="text-[13px] text-muted">
                  {t.paymentMethod ? paymentLabels[t.paymentMethod] : '—'}
                </Text>
                <View style={{ flex: 1.2 }}>
                  <Text className="text-right text-[13px] font-semibold" style={{ color: income ? GREEN : RED }}>
                    {income ? '+' : '−'} {formatBRL(t.amount)}
                  </Text>
                  {income && t.feeAmount > 0 ? (
                    <Text className="text-right text-[11px] text-muted">líquido {formatBRL(t.netAmount)}</Text>
                  ) : null}
                </View>
                <View style={{ width: 32 }} className="items-end">
                  {!income ? (
                    <Pressable
                      accessibilityRole="button"
                      accessibilityLabel="Excluir despesa"
                      onPress={() => onRemoveExpense(t)}
                      hitSlop={6}
                      className="p-1 active:opacity-60">
                      <Ionicons name="trash-outline" size={15} color={colors.muted} />
                    </Pressable>
                  ) : null}
                </View>
              </View>
            );
          })}
        </>
      ) : (
        <View className="py-6">
          <EmptyState icon="receipt-outline" text={emptyText} />
        </View>
      )}
    </Card>
  );
}
