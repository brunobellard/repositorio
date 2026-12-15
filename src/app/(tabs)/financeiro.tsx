import Ionicons from '@expo/vector-icons/Ionicons';
import { router } from 'expo-router';
import { type ComponentProps, useState } from 'react';
import { Pressable, RefreshControl, ScrollView, Text, View } from 'react-native';

import { ExportFinanceSheet } from '@/components/export-sheets';
import { BalanceSummary } from '@/components/balance-summary';
import { TeamCommissions } from '@/components/team-commissions';
import { FinanceChart, TransactionsTable } from '@/components/desktop/finance-desktop';
import { filteredSummary, MobileFinanceFilters } from '@/components/finance-filters';
import { applyFinanceFilter, balanceOf, EMPTY_FINANCE_FILTER, type FinanceFilter, isFilterActive } from '@/lib/finance-filter';
import { useDesktop } from '@/hooks/useDesktop';
import { FinanceSkeleton } from '@/components/skeleton';
import { usePullToRefresh } from '@/lib/use-pull-to-refresh';
import { Card, EmptyState, Fab, Screen, ScreenTitle, SectionLabel, Segmented } from '@/components/ui';
import { useStore } from '@/data/store';
import { usePlanAccess } from '@/hooks/usePlanAccess';
import { requireFeature } from '@/lib/upgrade';
import { confirmAction, notify } from '@/lib/confirm';
import { addDays, formatDateShort, formatTime, MONTHS, startOfDay, startOfWeek } from '@/lib/dates';
import { formatBRL } from '@/lib/format';
import { colors, paymentLabels } from '@/theme/colors';

type Period = 'hoje' | 'semana' | 'mes';

/** Cor do tema misturada ao branco (opaca): fica mais clara que o fundo creme da página */
function onWhite(hex: string, alpha: number) {
  const m = /^#?([0-9a-f]{2})([0-9a-f]{2})([0-9a-f]{2})/i.exec(hex);
  if (!m) return '#FFFFFF';
  const mix = (c: string) => Math.round(255 + (parseInt(c, 16) - 255) * alpha);
  return `rgb(${mix(m[1])}, ${mix(m[2])}, ${mix(m[3])})`;
}

/** Cor do tema com transparência (#RRGGBB → rgba) */
function tint(hex: string, alpha: number) {
  const m = /^#?([0-9a-f]{2})([0-9a-f]{2})([0-9a-f]{2})/i.exec(hex);
  if (!m) return hex;
  return `rgba(${parseInt(m[1], 16)}, ${parseInt(m[2], 16)}, ${parseInt(m[3], 16)}, ${alpha})`;
}

function Stat({
  label,
  value,
  tone,
  hint,
  count,
  wide,
  icon,
  highlight,
}: {
  label: string;
  value: number;
  tone?: 'pos' | 'neg';
  hint?: string;
  /** Mostra o número puro (ex.: quantidade), sem R$ */
  count?: boolean;
  /** Computador: quatro cartões numa linha */
  wide?: boolean;
  /** Computador: ícone discreto ao lado do rótulo */
  icon?: ComponentProps<typeof Ionicons>['name'];
  /** Computador: cartão em destaque (borda no tom do tema) */
  highlight?: boolean;
}) {
  if (wide) {
    return (
      <View
        className={`mb-3 flex-1 rounded-card border p-4 ${highlight ? '' : 'border-line bg-surface'}`}
        // Destaque suave na cor do tema (borda a 40% e fundo a 5% sobre o branco do cartão), para qualquer paleta
        style={highlight ? { borderColor: tint(colors.primary, 0.4), backgroundColor: onWhite(colors.primary, 0.05) } : undefined}>
        <View className="flex-row items-center">
          {icon ? (
            <View className="mr-2 h-7 w-7 items-center justify-center rounded-full bg-primary-soft">
              <Ionicons name={icon} size={15} color={colors.primaryDark} />
            </View>
          ) : null}
          <Text className="flex-1 text-[13px] text-muted">{label}</Text>
        </View>
        <Text
          className="mt-2 text-[22px] font-bold"
          style={{ color: tone === 'neg' ? '#B91C1C' : tone === 'pos' ? '#15803D' : colors.ink }}>
          {count ? value : formatBRL(value)}
        </Text>
        {hint ? <Text className="mt-0.5 text-[12px] text-muted">{hint}</Text> : null}
      </View>
    );
  }
  return (
    <Card className="mb-3 w-[48%]">
      <Text className="text-xs text-muted">{label}</Text>
      <Text
        className="mt-1 text-lg font-bold"
        style={{ color: tone === 'neg' ? '#B2474F' : tone === 'pos' ? '#4A7356' : colors.ink }}>
        {count ? value : formatBRL(value)}
      </Text>
      {hint ? <Text className="mt-0.5 text-[11px] text-muted">{hint}</Text> : null}
    </Card>
  );
}

export default function FinanceiroScreen() {
  const { transactions, appointments, clients, packages, loading, refresh, deleteExpense, historyFrom } = useStore();

  /** Despesa lançada errado: exclui depois de confirmar. */
  function removeExpense(id: string, label: string, amount: number) {
    confirmAction('Excluir despesa?', `"${label}" (${formatBRL(amount)}) sai do Financeiro.`, async () => {
      if (await deleteExpense(id)) notify('Despesa excluída');
    }, 'Excluir');
  }
  const access = usePlanAccess();
  // Computador: cartões numa linha, gráfico, tabela e a coluna do saldo/equipe ao lado
  const desktop = useDesktop();
  const { refreshing, onRefresh } = usePullToRefresh(refresh);
  const [period, setPeriod] = useState<Period>('mes');
  // Mês mostrado (0 = este mês, -1 = mês passado…): UX-11
  const [monthOffset, setMonthOffset] = useState(0);
  const [exporting, setExporting] = useState(false);

  const now = new Date();
  const today = startOfDay(now);
  const monthStart = new Date(now.getFullYear(), now.getMonth() + monthOffset, 1);
  const monthEnd = new Date(monthStart.getFullYear(), monthStart.getMonth() + 1, 1);
  const isCurrentMonth = monthOffset === 0;
  // O app carrega só os últimos 12 meses: antes disso o mês pareceria vazio sem estar
  const oldestMonth = historyFrom ? new Date(new Date(historyFrom).getFullYear(), new Date(historyFrom).getMonth(), 1) : null;
  const canGoBack = !oldestMonth || monthStart > oldestMonth;
  // No mês atual dá para olhar hoje / semana / mês; meses passados mostram o mês inteiro.
  // Cartões e lista seguem sempre o mesmo período (antes os cartões eram do mês e a lista não)
  const activePeriod: Period = isCurrentMonth ? period : 'mes';
  const from =
    activePeriod === 'hoje'
      ? today
      : activePeriod === 'semana'
        ? startOfWeek(now)
        : monthStart;
  const to = isCurrentMonth ? new Date(8.64e15) : monthEnd;
  const periodLabel = activePeriod === 'hoje' ? 'hoje' : activePeriod === 'semana' ? 'na semana' : 'no mês';

  const sum = (
    list: typeof transactions,
    type: 'receita' | 'despesa',
    field: 'amount' | 'netAmount' | 'feeAmount' = 'amount',
  ) => list.filter((t) => t.type === type).reduce((s, t) => s + t[field], 0);

  const filtered = transactions
    .filter((t) => {
      const d = new Date(t.occurredAt);
      return d >= from && d < to;
    })
    .sort((a, b) => b.occurredAt.localeCompare(a.occurredAt));
  // Filtros da lista (pagamento e serviço): valem para o período aberto; trocar de mês ou período limpa
  const periodKey = `${monthOffset}:${activePeriod}`;
  const [listFilter, setListFilter] = useState<FinanceFilter>(EMPTY_FINANCE_FILTER);
  const [filterKey, setFilterKey] = useState(periodKey);
  if (filterKey !== periodKey) {
    // Trocou de período: apaga o filtro de vez (voltar ao período não traz o antigo de volta — BUG-042)
    setFilterKey(periodKey);
    setListFilter(EMPTY_FINANCE_FILTER);
  }
  const listed = applyFinanceFilter(filtered, listFilter);
  const income = sum(filtered, 'receita');
  const expense = sum(filtered, 'despesa');
  // Lucro líquido real: receitas já descontadas as taxas de maquininha, menos despesas
  const fees = sum(filtered, 'receita', 'feeAmount');
  const net = sum(filtered, 'receita', 'netAmount') - expense;
  const served = filtered.filter((t) => t.type === 'receita' && t.appointmentId).length;

  /** Nome completo de quem pagou (atendimento ou pacote) */
  function clientFullName(t: (typeof transactions)[number]): string | null {
    const clientId =
      (t.appointmentId && appointments.find((a) => a.id === t.appointmentId)?.clientId) ||
      (t.clientPackageId && packages.find((p) => p.id === t.clientPackageId)?.clientId) ||
      null;
    return (clientId && clients.find((x) => x.id === clientId)?.name) || null;
  }

  /** "Larissa O.": quem pagou, para reconhecer a linha sem abrir nada */
  function clientOf(t: (typeof transactions)[number]): string | null {
    const name = clientFullName(t);
    const c = name ? { name } : null;
    if (!c) return null;
    const [first, ...rest] = c.name.trim().split(/\s+/);
    return rest.length ? `${first} ${rest[rest.length - 1][0]}.` : first;
  }

  return (
    <Screen>
      <ScreenTitle
        title="Financeiro"
        subtitle={`${MONTHS[monthStart.getMonth()]} de ${monthStart.getFullYear()}`}
        above={
          desktop ? (
            // Computador: troca de mês direto no cabeçalho (‹ Dezembro de 2026 ›) e "Hoje" para voltar
            <View className="flex-row items-center">
              <Pressable
                accessibilityRole="button"
                accessibilityLabel="Mês anterior"
                accessibilityState={{ disabled: !canGoBack }}
                disabled={!canGoBack}
                onPress={() => setMonthOffset(monthOffset - 1)}
                hitSlop={6}
                className={`-ml-1 rounded-full p-0.5 hover:bg-line ${canGoBack ? '' : 'opacity-30'}`}>
                <Ionicons name="chevron-back" size={15} color={colors.muted} />
              </Pressable>
              <Text style={{ minWidth: 128 }} className="text-center text-sm font-medium text-muted">
                {MONTHS[monthStart.getMonth()]} de {monthStart.getFullYear()}
              </Text>
              <Pressable
                accessibilityRole="button"
                accessibilityLabel="Próximo mês"
                accessibilityState={{ disabled: monthOffset >= 12 }}
                disabled={monthOffset >= 12}
                onPress={() => setMonthOffset(monthOffset + 1)}
                hitSlop={6}
                className={`rounded-full p-0.5 hover:bg-line ${monthOffset >= 12 ? 'opacity-30' : ''}`}>
                <Ionicons name="chevron-forward" size={15} color={colors.muted} />
              </Pressable>
              {isCurrentMonth ? null : (
                <Pressable
                  accessibilityRole="button"
                  accessibilityLabel="Voltar para o mês atual"
                  onPress={() => setMonthOffset(0)}
                  className="ml-2 rounded-full border border-line bg-surface px-2.5 py-0.5 hover:bg-bg">
                  <Text className="text-[12px] font-semibold text-ink">Hoje</Text>
                </Pressable>
              )}
            </View>
          ) : undefined
        }
        right={
          desktop ? (
            // Computador: ações no topo à direita; a principal em destaque
            <View className="flex-row items-center gap-2">
              <Pressable accessibilityRole="button"
                onPress={() => requireFeature(access.hasExport, 'export') && setExporting(true)}
                accessibilityLabel="Exportar relatório"
                className="flex-row items-center rounded-full border border-line bg-surface px-3 py-1.5 hover:bg-bg active:opacity-70">
                <Ionicons name="download-outline" size={14} color={colors.ink} />
                <Text className="ml-1 text-[13px] font-semibold text-ink">Exportar</Text>
              </Pressable>
              <Pressable accessibilityRole="button"
                onPress={() => requireFeature(access.hasPackages, 'packages') && router.push('/pacote/novo')}
                accessibilityLabel="Vender pacote"
                className="flex-row items-center rounded-full border border-line bg-surface px-3 py-1.5 hover:bg-bg active:opacity-70">
                <Ionicons name="ticket-outline" size={14} color={colors.ink} />
                <Text className="ml-1 text-[13px] font-semibold text-ink">Vender pacote</Text>
              </Pressable>
              <Pressable accessibilityRole="button"
                onPress={() => router.push('/financeiro/despesa')}
                accessibilityLabel="Lançar despesa"
                className="flex-row items-center rounded-full bg-primary px-3.5 py-1.5 active:opacity-80">
                <Ionicons name="add" size={15} color={colors.onPrimary} />
                <Text className="ml-1 text-[13px] font-semibold text-on-primary">Lançar despesa</Text>
              </Pressable>
            </View>
          ) : undefined
        }
      />
      {/* Ações numa linha própria: no topo, ao lado do título, quebravam "Financeiro" em 375 px */}
      {desktop ? null : (
      <View className="-mt-1 mb-2 flex-row gap-2 px-5">
        <Pressable accessibilityRole="button"
          onPress={() => requireFeature(access.hasExport, 'export') && setExporting(true)}
          accessibilityLabel="Exportar relatório"
          className="flex-row items-center rounded-full border border-line bg-surface px-3 py-1.5 active:opacity-70">
          <Ionicons name="download-outline" size={14} color={colors.ink} />
          <Text className="ml-1 text-[13px] font-semibold text-ink">Exportar</Text>
        </Pressable>
        <Pressable accessibilityRole="button"
          onPress={() => requireFeature(access.hasPackages, 'packages') && router.push('/pacote/novo')}
          accessibilityLabel="Vender pacote"
          className="flex-row items-center rounded-full border border-line bg-surface px-3 py-1.5 active:opacity-70">
          <Ionicons name="ticket-outline" size={14} color={colors.ink} />
          <Text className="ml-1 text-[13px] font-semibold text-ink">Vender pacote</Text>
        </Pressable>
      </View>
      )}
      <ExportFinanceSheet visible={exporting} onClose={() => setExporting(false)} />
      {loading ? (
        <FinanceSkeleton />
      ) : (
      <ScrollView
        // Espaço para o botão "+ Despesa" não cobrir o último valor da lista
        contentContainerStyle={{ paddingHorizontal: desktop ? 24 : 20, paddingBottom: desktop ? 40 : 150 }}
        refreshControl={
          <RefreshControl refreshing={refreshing} onRefresh={onRefresh} tintColor={colors.primary} colors={[colors.primary]} />
        }>
        {/* Mês: ‹ Novembro 2026 › (no computador fica no cabeçalho) */}
        {desktop ? null : (
        <View className="mb-3 flex-row items-center justify-between">
          <Pressable
            accessibilityRole="button"
            accessibilityLabel="Mês anterior"
            accessibilityState={{ disabled: !canGoBack }}
            disabled={!canGoBack}
            onPress={() => setMonthOffset(monthOffset - 1)}
            hitSlop={10}
            className={`rounded-full p-2 active:opacity-60 ${canGoBack ? '' : 'opacity-30'}`}>
            <Ionicons name="chevron-back" size={20} color={colors.ink} />
          </Pressable>
          <Text className="text-[16px] font-semibold text-ink">
            {MONTHS[monthStart.getMonth()]} {monthStart.getFullYear()}
          </Text>
          <Pressable
            accessibilityRole="button"
            accessibilityLabel="Próximo mês"
            accessibilityState={{ disabled: isCurrentMonth }}
            disabled={isCurrentMonth}
            onPress={() => setMonthOffset(Math.min(0, monthOffset + 1))}
            hitSlop={10}
            className={`rounded-full p-2 active:opacity-60 ${isCurrentMonth ? 'opacity-30' : ''}`}>
            <Ionicons name="chevron-forward" size={20} color={colors.ink} />
          </Pressable>
        </View>
        )}
        {isCurrentMonth ? (
          <View className="mb-3">
            <Segmented
              value={period}
              onChange={setPeriod}
              options={[
                { value: 'hoje', label: 'Hoje' },
                { value: 'semana', label: 'Esta semana' },
                { value: 'mes', label: 'Este mês' },
              ]}
            />
          </View>
        ) : null}

        <View className={desktop ? 'flex-row gap-3' : 'flex-row flex-wrap justify-between'}>
          <Stat wide={desktop} icon="trending-up-outline" label={`Faturamento ${periodLabel}`} value={income} />
          <Stat wide={desktop} icon="trending-down-outline" label={`Despesas ${periodLabel}`} value={expense} tone="neg" />
          <Stat
            wide={desktop}
            icon="wallet-outline"
            highlight
            label="Lucro líquido real"
            value={net}
            tone={net >= 0 ? 'pos' : 'neg'}
            hint={fees ? `já sem ${formatBRL(fees)} de taxas` : undefined}
          />
          <Stat wide={desktop} icon="checkmark-done-outline" label="Atendimentos pagos" value={served} count />
        </View>

        {desktop ? (
          <View className="mt-1">
            {/* Saldo das clientes e equipe (cada um só aparece quando tem o que mostrar) */}
            <BalanceSummary />
            <TeamCommissions
              from={from}
              to={isCurrentMonth ? new Date(now.getFullYear(), now.getMonth() + 1, 1) : monthEnd}
              periodLabel={periodLabel}
              isCurrentMonth={isCurrentMonth}
            />
            <View className="mt-4">
              <FinanceChart
                transactions={filtered}
                from={from}
                to={activePeriod === 'semana' ? addDays(startOfWeek(now), 7) : activePeriod === 'hoje' ? addDays(today, 1) : monthEnd}
              />
              <TransactionsTable
                transactions={filtered}
                clientOf={clientOf}
                clientFullName={clientFullName}
                onRemoveExpense={(t) => removeExpense(t.id, t.description || t.category, t.amount)}
                onAddFirst={() => router.push('/financeiro/despesa')}
                filter={listFilter}
                onFilterChange={setListFilter}
                emptyText={isCurrentMonth ? 'Nenhuma movimentação registrada neste período' : 'Nenhuma movimentação neste mês'}
              />
            </View>
          </View>
        ) : (
        <>

        {/* Saldo das clientes: o que ainda vão pagar e o crédito que têm guardado */}
        <BalanceSummary />

        {/* Equipe (Empresarial): quanto cada uma atendeu e a comissão a pagar */}
        <TeamCommissions
          from={from}
          to={isCurrentMonth ? new Date(now.getFullYear(), now.getMonth() + 1, 1) : monthEnd}
          periodLabel={periodLabel}
          isCurrentMonth={isCurrentMonth}
        />

        <SectionLabel>Transações</SectionLabel>
        <View className="mt-3">
          {filtered.length ? (
            <MobileFinanceFilters source={filtered} value={listFilter} onChange={setListFilter} resultCount={listed.length} />
          ) : null}
          {filtered.length && isFilterActive(listFilter) ? (
            <Text className="mb-2 text-[13px] text-muted">{filteredSummary(listed.length, balanceOf(listed))}</Text>
          ) : null}
          {filtered.length && !listed.length ? (
            <EmptyState compact icon="filter-outline" text="Nada encontrado com esses filtros" />
          ) : null}
          {listed.length ? (
            <Card className="py-1">
              {listed.map((t, i) => {
                const income = t.type === 'receita';
                return (
                  <View key={t.id} className={`flex-row items-center py-3 ${i ? 'border-t border-line' : ''}`}>
                    <View
                      className="h-9 w-9 items-center justify-center rounded-full"
                      style={{ backgroundColor: income ? '#EAF2EC' : '#F8E9EA' }}>
                      <Ionicons
                        name={income ? 'arrow-down' : 'arrow-up'}
                        size={16}
                        color={income ? '#4A7356' : '#B2474F'}
                      />
                    </View>
                    <View className="ml-3 flex-1">
                      <Text numberOfLines={1} className="text-[14px] font-medium text-ink">
                        {t.description || t.category}
                        {clientOf(t) ? <Text className="font-normal text-muted"> · {clientOf(t)}</Text> : null}
                      </Text>
                      <Text className="text-xs text-muted">
                        {formatDateShort(t.occurredAt)} {formatTime(t.occurredAt)} · {t.category}
                        {t.paymentMethod ? ` · ${paymentLabels[t.paymentMethod]}` : ''}
                      </Text>
                      {income && t.feeAmount > 0 ? (
                        <Text className="text-[11px] text-muted">
                          Taxa {formatBRL(t.feeAmount)} · líquido {formatBRL(t.netAmount)}
                        </Text>
                      ) : null}
                    </View>
                    <Text
                      className="text-[14px] font-semibold"
                      style={{ color: income ? '#4A7356' : '#B2474F' }}>
                      {income ? '+' : '−'} {formatBRL(t.amount)}
                    </Text>
                    {!income ? (
                      <Pressable accessibilityRole="button"
                        onPress={() => removeExpense(t.id, t.description || t.category, t.amount)}
                        hitSlop={8}
                        accessibilityLabel="Excluir despesa"
                        className="ml-2 p-1 active:opacity-60">
                        <Ionicons name="trash-outline" size={17} color={colors.muted} />
                      </Pressable>
                    ) : null}
                  </View>
                );
              })}
            </Card>
          ) : filtered.length ? null : (
            <EmptyState
              icon="receipt-outline"
              text={isCurrentMonth ? 'Nenhuma movimentação registrada neste período' : 'Nenhuma movimentação neste mês'}
              subtitle="Receitas entram ao concluir atendimentos ou vender pacotes."
              actionLabel="+ Lançar despesa"
              onAction={() => router.push('/financeiro/despesa')}
            />
          )}
        </View>
        </>
        )}
      </ScrollView>
      )}
      {/* Lista vazia já tem o "+ Lançar despesa" no meio da tela: o botão flutuante ficaria por cima dele */}
      {desktop || (!loading && !filtered.length) ? null : (
        <Fab icon="add" text="Despesa" label="Lançar despesa" onPress={() => router.push('/financeiro/despesa')} />
      )}
    </Screen>
  );
}
