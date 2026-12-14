// Computador, Financeiro: gráfico do período e tabela de transações com filtro.
import Ionicons from '@expo/vector-icons/Ionicons';
import { type ComponentProps, useState } from 'react';
import { Pressable, Text, TextInput, View, type ViewStyle } from 'react-native';

import { ActiveFilterPills, DesktopFinanceFilters, filteredSummary } from '@/components/finance-filters';
import { Card, EmptyState } from '@/components/ui';
import { addDays, formatDateShort, formatTime, startOfDay, WEEKDAYS_SHORT } from '@/lib/dates';
import { applyFinanceFilter, balanceOf, EMPTY_FINANCE_FILTER, type FinanceFilter, isFilterActive } from '@/lib/finance-filter';
import { formatBRL, normalize } from '@/lib/format';
import { colors, paymentLabels } from '@/theme/colors';
import type { PaymentMethod, Transaction } from '@/types';

const GREEN = '#15803D';
const RED = '#B91C1C';
const CHART_HEIGHT = 180;
/** Rótulos do eixo dos valores: R$ 1,2 mil, R$ 350 */
const short = (v: number) =>
  v >= 1000 ? `R$ ${(v / 1000).toLocaleString('pt-BR', { maximumFractionDigits: 1 })} mil` : `R$ ${Math.round(v)}`;
/** Escala "redonda" para a grade: 1, 2, 2,5 ou 5 × 10ⁿ acima do maior valor */
function niceMax(v: number) {
  if (v <= 0) return 100;
  const p = Math.pow(10, Math.floor(Math.log10(v)));
  for (const m of [1, 2, 2.5, 5, 10]) if (m * p >= v) return m * p;
  return 10 * p;
}

/** Barras por dia: o que entrou (verde) e o que saiu (vermelho). Passar o mouse (ou tocar) mostra o dia. */
export function FinanceChart({ transactions, from, to }: { transactions: Transaction[]; from: Date; to: Date }) {
  const [hovered, setHovered] = useState<number | null>(null);
  // Clique fixa o dia (outro clique no mesmo dia solta); sem fixar, vale o que está sob o mouse
  const [pinned, setPinned] = useState<number | null>(null);
  const hover = pinned ?? hovered;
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
  const max = niceMax(top);
  const todayMs = startOfDay(new Date()).getTime();
  const few = days.length <= 7;
  // Barras mais grossas no espaço largo: semana 28 px, mês 10 px (cada uma)
  const barWidth = few ? 28 : 10;
  const grid = [1, 0.75, 0.5, 0.25];
  const tip = hover !== null ? totals[hover] : null;
  const AXIS = 64;

  // Mês sem lançamentos: cartão baixo com o aviso, sem eixo, barras nem caixinha
  if (!top) {
    return (
      <Card className="mb-4">
        <Text className="text-[14px] font-semibold text-ink">Movimento por dia</Text>
        <View style={{ minHeight: 140 }} className="items-center justify-center">
          <View className="mb-2 h-10 w-10 items-center justify-center rounded-full bg-primary-soft">
            <Ionicons name="bar-chart-outline" size={18} color={colors.primaryDark} />
          </View>
          <Text className="text-[13px] text-muted">Nenhuma movimentação registrada neste período</Text>
        </View>
      </Card>
    );
  }

  return (
    <Card className="mb-4">
      <View className="mb-3 flex-row items-center">
        <Text className="flex-1 text-[14px] font-semibold text-ink">Movimento por dia</Text>
        <View style={{ width: 10, height: 10, borderRadius: 2, backgroundColor: GREEN, marginRight: 6 }} />
        <Text style={{ marginRight: 16 }} className="text-[12px] text-muted">Entradas</Text>
        <View style={{ width: 10, height: 10, borderRadius: 2, backgroundColor: RED, marginRight: 6 }} />
        <Text className="text-[12px] text-muted">Saídas</Text>
      </View>
      <View className="flex-row">
        {/* Eixo dos valores */}
        <View style={{ width: AXIS, height: CHART_HEIGHT }}>
          {top
            ? grid.map((g) => (
                <Text
                  key={g}
                  style={{ position: 'absolute', top: (1 - g) * CHART_HEIGHT - 7, right: 8 }}
                  className="text-[10px] text-muted">
                  {short(g * max)}
                </Text>
              ))
            : null}
        </View>
        <View style={{ flex: 1, height: CHART_HEIGHT }} className="border-b border-line">
          {/* Grade tracejada bem suave */}
          {grid.map((g) => (
            <View
              key={g}
              pointerEvents="none"
              style={{
                position: 'absolute',
                top: (1 - g) * CHART_HEIGHT,
                left: 0,
                right: 0,
                borderTopWidth: 1,
                borderStyle: 'dashed',
                borderColor: colors.line,
              }}
            />
          ))}
          <View style={{ flex: 1 }} className="flex-row items-end">
            {totals.map((t, i) => (
              <Pressable
                key={t.day.toISOString()}
                accessibilityLabel={`${formatDateShort(t.day.toISOString())}: entrou ${formatBRL(t.income)}, saiu ${formatBRL(t.expense)}`}
                onHoverIn={() => setHovered(i)}
                onHoverOut={() => setHovered((h) => (h === i ? null : h))}
                onPress={() => setPinned((p) => (p === i ? null : i))}
                className="flex-1 flex-row items-end justify-center rounded-t-md"
                style={{ height: '100%', gap: 2, backgroundColor: hover === i ? 'rgba(120, 100, 105, 0.06)' : undefined }}>
                <View
                  style={{
                    width: barWidth,
                    maxWidth: '45%',
                    height: t.income ? Math.max(2, (t.income / max) * CHART_HEIGHT) : 0,
                    backgroundColor: GREEN,
                    borderTopLeftRadius: 3,
                    borderTopRightRadius: 3,
                    opacity: t.day.getTime() > todayMs ? 0.35 : 1,
                  }}
                />
                <View
                  style={{
                    width: barWidth,
                    maxWidth: '45%',
                    height: t.expense ? Math.max(2, (t.expense / max) * CHART_HEIGHT) : 0,
                    backgroundColor: RED,
                    borderTopLeftRadius: 3,
                    borderTopRightRadius: 3,
                  }}
                />
              </Pressable>
            ))}
          </View>
          {/* Dica flutuante: data, entradas e saídas do dia */}
          {tip && hover !== null ? (
            <View
              pointerEvents="none"
              style={{
                position: 'absolute',
                top: 4,
                left: `${((hover + 0.5) / totals.length) * 100}%`,
                transform: [{ translateX: hover > totals.length / 2 ? -172 : 12 }],
                width: 160,
                boxShadow: '0 6px 18px rgba(42, 35, 38, 0.14)',
              }}
              className="rounded-xl border border-line bg-surface px-3 py-2">
              <Text className="mb-1 text-[12px] font-semibold text-ink">
                {WEEKDAYS_SHORT[tip.day.getDay()]}, {formatDateShort(tip.day.toISOString())}
              </Text>
              <View className="flex-row items-center justify-between">
                <Text className="text-[12px] text-muted">Entradas</Text>
                <Text style={{ color: GREEN }} className="text-[12px] font-semibold">
                  {formatBRL(tip.income)}
                </Text>
              </View>
              <View className="flex-row items-center justify-between">
                <Text className="text-[12px] text-muted">Saídas</Text>
                <Text style={{ color: RED }} className="text-[12px] font-semibold">
                  {formatBRL(tip.expense)}
                </Text>
              </View>
            </View>
          ) : null}
        </View>
      </View>
      <View className="mt-1 flex-row" style={{ paddingLeft: AXIS }}>
        {totals.map((t, i) => (
          <Text
            key={t.day.toISOString()}
            className={`flex-1 text-center text-[11px] ${t.day.getTime() === todayMs ? 'font-bold text-ink' : 'text-muted'}`}>
            {few ? `${WEEKDAYS_SHORT[t.day.getDay()]} ${t.day.getDate()}` : i % 3 === 0 || t.day.getTime() === todayMs ? t.day.getDate() : ''}
          </Text>
        ))}
      </View>
      <Text className="mt-2 text-[11px] text-muted">
        {top ? 'Passe o mouse (ou toque) numa barra para ver o dia' : 'Nenhuma movimentação no período'}
      </Text>
    </Card>
  );
}

type Kind = 'todas' | 'receita' | 'despesa';

/** Selo da forma de pagamento: cor suave para bater o olho */
const METHOD_STYLE: Record<PaymentMethod, { bg: string; fg: string; icon: ComponentProps<typeof Ionicons>['name'] }> = {
  pix: { bg: '#E6F4F1', fg: '#0F6B5C', icon: 'flash-outline' },
  credito: { bg: '#EEF0FA', fg: '#3F4C8A', icon: 'card-outline' },
  debito: { bg: '#F3EEF8', fg: '#6A4B8A', icon: 'card-outline' },
  dinheiro: { bg: '#EEF5E9', fg: '#3F6B2E', icon: 'cash-outline' },
};

function MethodBadge({ method }: { method?: PaymentMethod | null }) {
  if (!method) return <Text className="text-[13px] text-muted">—</Text>;
  const m = METHOD_STYLE[method];
  return (
    <View style={{ backgroundColor: m.bg }} className="flex-row items-center self-start rounded-full px-2 py-0.5">
      <Ionicons name={m.icon} size={11} color={m.fg} />
      <Text style={{ color: m.fg }} className="ml-1 text-[11px] font-semibold">
        {paymentLabels[method]}
      </Text>
    </View>
  );
}

/** Rolagem lateral só no navegador, se a janela ficar estreita demais para a tabela */
const SCROLL_X = { overflowX: 'auto' } as unknown as ViewStyle;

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
  clientFullName,
  onRemoveExpense,
  emptyText,
  onAddFirst,
  filter = EMPTY_FINANCE_FILTER,
  onFilterChange,
}: {
  /** Filtros por forma de pagamento e serviço (guardados na tela, para trocar de mês limpar) */
  filter?: FinanceFilter;
  onFilterChange?: (f: FinanceFilter) => void;
  /** Sem nenhum lançamento: link para lançar o primeiro */
  onAddFirst?: () => void;
  transactions: Transaction[];
  clientOf: (t: Transaction) => string | null;
  /** Nome completo de quem pagou: a busca acha também pelo sobrenome */
  clientFullName?: (t: Transaction) => string | null;
  onRemoveExpense: (t: Transaction) => void;
  emptyText: string;
}) {
  const [kind, setKind] = useState<Kind>('todas');
  const [query, setQuery] = useState('');
  const q = normalize(query.trim());
  const list = applyFinanceFilter(transactions, filter).filter(
    (t) =>
      (kind === 'todas' || t.type === kind) &&
      (!q || normalize(`${t.description ?? ''} ${t.category} ${(clientFullName ?? clientOf)(t) ?? ''}`).includes(q)),
  );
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
      {/* Quebra em duas linhas quando não cabe (ex.: 1024 px com os filtros) */}
      <View className="flex-row flex-wrap items-center border-b border-line px-4 py-3" style={{ rowGap: 8 }}>
        <Text style={{ marginRight: 16 }} className="text-[14px] font-semibold text-ink">
          Transações
        </Text>
        {chip('todas', 'Todas')}
        {chip('receita', 'Entradas')}
        {chip('despesa', 'Saídas')}
        {/* Busca rápida por cliente ou descrição, na mesma linha dos filtros */}
        <View className="ml-2 flex-1 flex-row items-center rounded-full border border-line bg-bg px-3" style={{ minWidth: 180, maxWidth: 320 }}>
          <Ionicons name="search" size={14} color={colors.muted} />
          <TextInput
            value={query}
            onChangeText={setQuery}
            placeholder="Cliente ou descrição"
            placeholderTextColor={colors.muted}
            accessibilityLabel="Buscar cliente ou descrição"
            className="flex-1 px-2 py-1.5 text-[13px] text-ink"
          />
          {query ? (
            <Pressable accessibilityRole="button" accessibilityLabel="Limpar busca" onPress={() => setQuery('')} hitSlop={6}>
              <Ionicons name="close-circle" size={15} color={colors.muted} />
            </Pressable>
          ) : null}
        </View>
        {onFilterChange ? <DesktopFinanceFilters source={transactions} value={filter} onChange={onFilterChange} /> : null}
        <View className="flex-1" />
        {/* Quantas e o saldo do que está na tabela (com filtro, só do filtrado) */}
        <Text className="ml-3 text-[12px] text-muted">{filteredSummary(list.length, balanceOf(list))}</Text>
      </View>
      {onFilterChange && isFilterActive(filter) ? (
        <View className="border-b border-line px-4 pt-2">
          <ActiveFilterPills value={filter} onChange={onFilterChange} />
        </View>
      ) : null}
      {list.length ? (
        <View style={SCROLL_X}>
        <View style={{ minWidth: 760 }}>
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
                <View style={{ flex: 1.1 }}>
                  <MethodBadge method={t.paymentMethod} />
                </View>
                <View style={{ flex: 1.2 }}>
                  <Text className="text-right text-[13px] font-semibold" style={{ color: income ? GREEN : RED }}>
                    {income ? '+' : '−'}{formatBRL(t.amount)}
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
        </View>
        </View>
      ) : (
        <View className="items-center py-2">
          <EmptyState compact icon="receipt-outline" text={q || isFilterActive(filter) ? 'Nada encontrado com esses filtros' : emptyText} />
          {!q && !transactions.length && onAddFirst ? (
            <Pressable accessibilityRole="button" onPress={onAddFirst} hitSlop={6} className="-mt-2 mb-4 rounded-full px-3 py-1 hover:bg-bg">
              <Text className="text-[13px] font-semibold text-primary-dark">+ Lançar primeira movimentação</Text>
            </Pressable>
          ) : null}
        </View>
      )}
    </Card>
  );
}
