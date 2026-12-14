// Financeiro: filtros da lista de transações por forma de pagamento e por serviço.
// Os filtros valem só para a lista (os cartões e o gráfico continuam com o período inteiro).
import type { PaymentMethod, Transaction } from '@/types';

export interface FinanceFilter {
  /** Formas de pagamento marcadas (vazio = todas) */
  methods: PaymentMethod[];
  /** Serviços marcados (vazio = todos) */
  services: string[];
}

export const EMPTY_FINANCE_FILTER: FinanceFilter = { methods: [], services: [] };

export const PAYMENT_ORDER: PaymentMethod[] = ['pix', 'credito', 'debito', 'dinheiro'];

/** Serviços de uma receita de atendimento: a descrição junta os nomes ("Corte + Escova") */
export function servicesOf(t: Transaction): string[] {
  if (t.type !== 'receita' || !t.appointmentId || !t.description) return [];
  return t.description
    .split(' + ')
    .map((s) => s.trim())
    .filter(Boolean);
}

/** Serviços que aparecem nas transações, do mais frequente ao menos, com a contagem */
export function serviceOptions(list: Transaction[]): { name: string; count: number }[] {
  const counts = new Map<string, number>();
  for (const t of list) for (const s of new Set(servicesOf(t))) counts.set(s, (counts.get(s) ?? 0) + 1);
  return [...counts.entries()]
    .map(([name, count]) => ({ name, count }))
    .sort((a, b) => b.count - a.count || a.name.localeCompare(b.name, 'pt-BR'));
}

/** Formas de pagamento que aparecem nas transações, na ordem fixa, com a contagem */
export function methodOptions(list: Transaction[]): { method: PaymentMethod; count: number }[] {
  return PAYMENT_ORDER.map((method) => ({ method, count: list.filter((t) => t.paymentMethod === method).length })).filter(
    (o) => o.count > 0,
  );
}

export function isFilterActive(f: FinanceFilter): boolean {
  return f.methods.length > 0 || f.services.length > 0;
}

/** Aplica os filtros: forma de pagamento OU entre si, serviço OU entre si, e E entre os dois grupos */
export function applyFinanceFilter(list: Transaction[], f: FinanceFilter): Transaction[] {
  if (!isFilterActive(f)) return list;
  return list.filter((t) => {
    if (f.methods.length && (!t.paymentMethod || !f.methods.includes(t.paymentMethod))) return false;
    if (f.services.length) {
      const mine = servicesOf(t);
      if (!f.services.some((s) => mine.includes(s))) return false;
    }
    return true;
  });
}

/** Saldo do que está na lista: entradas menos saídas */
export function balanceOf(list: Transaction[]): number {
  return list.reduce((s, t) => s + (t.type === 'receita' ? t.amount : -t.amount), 0);
}

export function toggleIn<T>(list: T[], item: T): T[] {
  return list.includes(item) ? list.filter((x) => x !== item) : [...list, item];
}
