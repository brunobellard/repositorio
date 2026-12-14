// Computador, Clientes: tabela com nome, WhatsApp, última visita, atendimentos, saldo e aniversário.
// Clicar no título da coluna ordena; clicar na linha abre a ficha ao lado.
import Ionicons from '@expo/vector-icons/Ionicons';
import { useMemo, useState } from 'react';
import { Pressable, ScrollView, Text, View } from 'react-native';

import { Avatar } from '@/components/ui';
import { formatDateShort } from '@/lib/dates';
import { formatBRL, formatPhone } from '@/lib/format';
import { colors } from '@/theme/colors';
import type { Client } from '@/types';

type SortKey = 'nome' | 'visita' | 'atendimentos' | 'saldo';

export interface ClientRowData {
  client: Client;
  lastVisit?: string;
  visits: number;
  /** positivo = crédito, negativo = deve */
  balance: number;
}

function Head({
  label,
  flex,
  sortKey,
  sort,
  onSort,
  right,
}: {
  label: string;
  flex: number;
  sortKey?: SortKey;
  sort: { key: SortKey; asc: boolean };
  onSort: (k: SortKey) => void;
  right?: boolean;
}) {
  const on = sortKey && sort.key === sortKey;
  const text = (
    <Text className={`text-[11px] font-semibold uppercase tracking-wider ${on ? 'text-ink' : 'text-muted'}`}>
      {label}
      {on ? (sort.asc ? ' ↑' : ' ↓') : ''}
    </Text>
  );
  return sortKey ? (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={`Ordenar por ${label.toLowerCase()}`}
      onPress={() => onSort(sortKey)}
      style={{ flex, alignItems: right ? 'flex-end' : 'flex-start' }}>
      {text}
    </Pressable>
  ) : (
    <View style={{ flex, alignItems: right ? 'flex-end' : 'flex-start' }}>{text}</View>
  );
}

export function ClientsTable({
  rows,
  selectedId,
  onOpen,
  empty,
}: {
  rows: ClientRowData[];
  selectedId: string | null;
  onOpen: (id: string) => void;
  empty: React.ReactNode;
}) {
  const [sort, setSort] = useState<{ key: SortKey; asc: boolean }>({ key: 'nome', asc: true });
  const onSort = (key: SortKey) => setSort((s) => (s.key === key ? { key, asc: !s.asc } : { key, asc: key === 'nome' }));
  const sorted = useMemo(() => {
    const list = [...rows];
    const dir = sort.asc ? 1 : -1;
    list.sort((a, b) => {
      if (sort.key === 'visita') return dir * (a.lastVisit ?? '').localeCompare(b.lastVisit ?? '');
      if (sort.key === 'atendimentos') return dir * (a.visits - b.visits);
      if (sort.key === 'saldo') return dir * (a.balance - b.balance);
      return dir * a.client.name.localeCompare(b.client.name);
    });
    return list;
  }, [rows, sort]);

  if (!rows.length) return <>{empty}</>;
  return (
    <View className="flex-1 overflow-hidden rounded-card border border-line bg-surface">
      <View className="flex-row items-center border-b border-line bg-bg px-4 py-2.5">
        <Head label="Nome" flex={2.4} sortKey="nome" sort={sort} onSort={onSort} />
        <Head label="WhatsApp" flex={1.5} sort={sort} onSort={onSort} />
        <Head label="Última visita" flex={1.2} sortKey="visita" sort={sort} onSort={onSort} />
        <Head label="Atendimentos" flex={1.1} sortKey="atendimentos" sort={sort} onSort={onSort} right />
        <Head label="Saldo" flex={1.2} sortKey="saldo" sort={sort} onSort={onSort} right />
        <Head label="Aniversário" flex={1} sort={sort} onSort={onSort} right />
      </View>
      <ScrollView>
        {sorted.map((r, i) => {
          const c = r.client;
          const on = c.id === selectedId;
          const [, bm, bd] = (c.birthDate ?? '').split('-');
          return (
            <Pressable
              key={c.id}
              accessibilityRole="button"
              accessibilityLabel={`Abrir ficha de ${c.name}`}
              onPress={() => onOpen(c.id)}
              className={`flex-row items-center px-4 py-2.5 hover:bg-bg ${i ? 'border-t border-line' : ''} ${on ? 'bg-primary-soft' : ''}`}>
              <View style={{ flex: 2.4 }} className="flex-row items-center pr-2">
                <Avatar name={c.name} size={30} />
                <Text numberOfLines={1} className="ml-2.5 flex-1 text-[14px] font-medium text-ink">
                  {c.name}
                </Text>
              </View>
              <Text style={{ flex: 1.5 }} numberOfLines={1} className="text-[13px] text-muted">
                {c.whatsapp ? formatPhone(c.whatsapp) : '—'}
              </Text>
              <Text style={{ flex: 1.2 }} className="text-[13px] text-muted">
                {r.lastVisit ? formatDateShort(r.lastVisit) : '—'}
              </Text>
              <Text style={{ flex: 1.1 }} className="text-right text-[13px] text-ink">
                {r.visits || '—'}
              </Text>
              <Text
                style={{ flex: 1.2, color: r.balance < 0 ? '#B2474F' : r.balance > 0 ? '#4A7356' : colors.muted }}
                className="text-right text-[13px] font-medium">
                {r.balance ? `${r.balance < 0 ? 'deve ' : 'crédito '}${formatBRL(Math.abs(r.balance))}` : '—'}
              </Text>
              <Text style={{ flex: 1 }} className="text-right text-[13px] text-muted">
                {bd && bm ? `${bd}/${bm}` : '—'}
              </Text>
            </Pressable>
          );
        })}
      </ScrollView>
    </View>
  );
}

/** Ficha ao lado da tabela, com o botão de fechar */
export function SidePanelFrame({ onClose, children }: { onClose: () => void; children: React.ReactNode }) {
  return (
    <View style={{ width: 460, borderLeftWidth: 1, borderLeftColor: colors.line }} className="bg-bg">
      <View className="flex-row items-center justify-end border-b border-line bg-surface px-3 py-2">
        <Text className="flex-1 pl-2 text-[13px] font-semibold uppercase tracking-wider text-muted">Ficha da cliente</Text>
        <Pressable accessibilityRole="button" accessibilityLabel="Fechar (Esc)" onPress={onClose} hitSlop={8} className="p-1">
          <Ionicons name="close" size={20} color={colors.muted} />
        </Pressable>
      </View>
      <View className="flex-1">{children}</View>
    </View>
  );
}
