// Financeiro: filtros da lista de transações por forma de pagamento e por serviço.
// Computador: botões "Pagamento" e "Serviço" que abrem uma lista logo abaixo.
// Celular: botão "Filtrar" que abre uma folha com as duas listas.
import Ionicons from '@expo/vector-icons/Ionicons';
import { type ComponentRef, useRef, useState } from 'react';
import { Modal, Pressable, ScrollView, Text, useWindowDimensions, View } from 'react-native';

import { Sheet } from '@/components/sheet';
import { Chip } from '@/components/ui';
import {
  type FinanceFilter,
  isFilterActive,
  methodOptions,
  serviceOptions,
  toggleIn,
} from '@/lib/finance-filter';
import { formatBRL } from '@/lib/format';
import { colors, paymentLabels } from '@/theme/colors';
import type { Transaction } from '@/types';

type Props = { source: Transaction[]; value: FinanceFilter; onChange: (f: FinanceFilter) => void };

/** "12 transações · +R$ 1.240,00": quantas e o saldo do que está na lista */
export function filteredSummary(count: number, balance: number) {
  const sign = balance > 0 ? '+' : balance < 0 ? '−' : '';
  return `${count} ${count === 1 ? 'transação' : 'transações'} · ${sign}${formatBRL(Math.abs(balance))}`;
}

function PaymentList({ source, value, onChange }: Props) {
  const options = methodOptions(source);
  if (!options.length) return <Text className="py-2 text-[13px] text-muted">Nenhuma forma de pagamento no período.</Text>;
  return (
    <View className="flex-row flex-wrap">
      {options.map((o) => (
        <Chip
          key={o.method}
          label={`${paymentLabels[o.method]} (${o.count})`}
          selected={value.methods.includes(o.method)}
          onPress={() => onChange({ ...value, methods: toggleIn(value.methods, o.method) })}
        />
      ))}
    </View>
  );
}

function ServiceList({ source, value, onChange }: Props) {
  const options = serviceOptions(source);
  if (!options.length) return <Text className="py-2 text-[13px] text-muted">Nenhum atendimento no período.</Text>;
  return (
    <View className="flex-row flex-wrap">
      {options.map((o) => (
        <Chip
          key={o.name}
          label={`${o.name} (${o.count})`}
          selected={value.services.includes(o.name)}
          onPress={() => onChange({ ...value, services: toggleIn(value.services, o.name) })}
        />
      ))}
    </View>
  );
}

/** Selos dos filtros ligados, cada um com ✕, e "Limpar filtros" */
export function ActiveFilterPills({ value, onChange }: Omit<Props, 'source'>) {
  if (!isFilterActive(value)) return null;
  const pill = (key: string, label: string, onRemove: () => void) => (
    <Pressable
      key={key}
      accessibilityRole="button"
      accessibilityLabel={`Tirar filtro ${label}`}
      onPress={onRemove}
      className="mb-2 mr-2 flex-row items-center rounded-full border border-primary bg-primary-soft px-3 py-1">
      <Text className="text-[13px] font-semibold text-primary-dark">{label}</Text>
      <Ionicons name="close" size={14} color={colors.primaryDark} style={{ marginLeft: 4 }} />
    </Pressable>
  );
  return (
    <View className="flex-row flex-wrap items-center">
      {value.methods.map((m) =>
        pill(`m-${m}`, paymentLabels[m], () => onChange({ ...value, methods: value.methods.filter((x) => x !== m) })),
      )}
      {value.services.map((s) =>
        pill(`s-${s}`, s, () => onChange({ ...value, services: value.services.filter((x) => x !== s) })),
      )}
      <Pressable
        accessibilityRole="button"
        onPress={() => onChange({ methods: [], services: [] })}
        hitSlop={6}
        className="mb-2 px-1 py-1">
        <Text className="text-[13px] font-semibold text-primary-dark">Limpar filtros</Text>
      </Pressable>
    </View>
  );
}

/** Computador: botão que abre a lista logo abaixo dele */
function MenuButton({
  label,
  count,
  title,
  children,
}: {
  label: string;
  count: number;
  title: string;
  children: React.ReactNode;
}) {
  const ref = useRef<ComponentRef<typeof Pressable>>(null);
  const win = useWindowDimensions();
  // Onde a lista abre: embaixo do botão, ou em cima quando falta espaço até o fim da janela (BUG-043)
  const [pos, setPos] = useState<{ x: number; top?: number; bottom?: number; maxHeight: number } | null>(null);
  function open() {
    ref.current?.measureInWindow((x, y, _w, h) => {
      const below = win.height - (y + h) - 18;
      const above = y - 18;
      if (below >= 220 || below >= above) setPos({ x, top: y + h + 6, maxHeight: Math.min(360, below) });
      else setPos({ x, bottom: win.height - y + 6, maxHeight: Math.min(360, above) });
    });
  }
  // Fecha depois do clique terminar: senão o mesmo clique chega ao que está embaixo da lista (ex.: a dica do gráfico)
  const close = () => {
    setTimeout(() => setPos(null), 0);
  };
  const active = count > 0;
  return (
    <>
      <Pressable
        ref={ref}
        accessibilityRole="button"
        accessibilityLabel={active ? `${label}, ${count} marcado${count > 1 ? 's' : ''}` : label}
        accessibilityState={{ expanded: !!pos }}
        onPress={open}
        className={`ml-2 flex-row items-center rounded-full border px-3 py-1 hover:bg-bg ${
          active ? 'border-primary bg-primary-soft' : 'border-line bg-surface'
        }`}>
        <Text className={`text-[13px] ${active ? 'font-semibold text-primary-dark' : 'text-ink'}`}>
          {label}
          {active ? ` · ${count}` : ''}
        </Text>
        <Ionicons name="chevron-down" size={13} color={active ? colors.primaryDark : colors.muted} style={{ marginLeft: 4 }} />
      </Pressable>
      <Modal visible={!!pos} transparent animationType="none" onRequestClose={close}>
        <Pressable accessible={false} onPress={close} style={{ flex: 1 }}>
          <Pressable
            accessible={false}
            onPress={() => {}}
            style={{
              position: 'absolute',
              left: Math.max(8, Math.min(pos?.x ?? 0, win.width - 308)),
              top: pos?.top,
              bottom: pos?.bottom,
              width: 300,
              maxHeight: pos?.maxHeight ?? 360,
              borderRadius: 14,
              borderWidth: 1,
              borderColor: colors.line,
              backgroundColor: colors.surface,
              padding: 14,
              shadowColor: '#000',
              shadowOpacity: 0.12,
              shadowRadius: 16,
              shadowOffset: { width: 0, height: 6 },
            }}>
            <View className="mb-2 flex-row items-center justify-between">
              <Text className="text-[13px] font-semibold text-ink">{title}</Text>
              <Pressable accessibilityRole="button" accessibilityLabel="Fechar" onPress={close} hitSlop={8}>
                <Ionicons name="close" size={16} color={colors.muted} />
              </Pressable>
            </View>
            <ScrollView>{children}</ScrollView>
          </Pressable>
        </Pressable>
      </Modal>
    </>
  );
}

/** Computador: "Pagamento ▾" e "Serviço ▾" na linha da tabela */
export function DesktopFinanceFilters(props: Props) {
  return (
    <>
      <MenuButton label="Pagamento" count={props.value.methods.length} title="Forma de pagamento">
        <PaymentList {...props} />
      </MenuButton>
      <MenuButton label="Serviço" count={props.value.services.length} title="Serviço">
        <ServiceList {...props} />
      </MenuButton>
    </>
  );
}

/** Celular: botão "Filtrar" com folha das duas listas e, embaixo, os selos dos filtros ligados */
export function MobileFinanceFilters({ source, value, onChange, resultCount }: Props & { resultCount: number }) {
  const [open, setOpen] = useState(false);
  const n = value.methods.length + value.services.length;
  return (
    <View className="mb-1">
      <Pressable
        accessibilityRole="button"
        accessibilityLabel={n ? `Filtrar, ${n} filtro${n > 1 ? 's' : ''} ligado${n > 1 ? 's' : ''}` : 'Filtrar'}
        onPress={() => setOpen(true)}
        className={`mb-2 flex-row items-center self-start rounded-full border px-3.5 py-2 active:opacity-70 ${
          n ? 'border-primary bg-primary-soft' : 'border-line bg-surface'
        }`}>
        <Ionicons name="options-outline" size={16} color={n ? colors.primaryDark : colors.ink} />
        <Text className={`ml-1.5 text-[14px] ${n ? 'font-semibold text-primary-dark' : 'font-medium text-ink'}`}>
          Filtrar{n ? ` · ${n}` : ''}
        </Text>
      </Pressable>
      <ActiveFilterPills value={value} onChange={onChange} />
      <Sheet visible={open} onClose={() => setOpen(false)} title="Filtrar transações">
        <ScrollView style={{ maxHeight: 420 }}>
          <Text className="mb-2 text-xs font-semibold uppercase tracking-wider text-muted">Forma de pagamento</Text>
          <PaymentList source={source} value={value} onChange={onChange} />
          <Text className="mb-2 mt-3 text-xs font-semibold uppercase tracking-wider text-muted">Serviço</Text>
          <ServiceList source={source} value={value} onChange={onChange} />
        </ScrollView>
        <View className="mt-3 flex-row items-center gap-3">
          {n ? (
            <Pressable
              accessibilityRole="button"
              onPress={() => onChange({ methods: [], services: [] })}
              className="flex-1 items-center rounded-2xl border border-line py-3.5 active:opacity-70">
              <Text className="text-[15px] font-semibold text-ink">Limpar</Text>
            </Pressable>
          ) : null}
          <Pressable
            accessibilityRole="button"
            onPress={() => setOpen(false)}
            style={{ backgroundColor: colors.primary }}
            className="flex-1 items-center rounded-2xl py-3.5 active:opacity-80">
            <Text className="text-[15px] font-semibold text-on-primary">
              Ver {resultCount} {resultCount === 1 ? 'transação' : 'transações'}
            </Text>
          </Pressable>
        </View>
      </Sheet>
    </View>
  );
}
