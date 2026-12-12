// Saldo da cliente: crédito (a favor) e dívida (ela deve), a partir dos movimentos.
import type { BalanceEntry, BalanceKind } from '@/types';

const round = (n: number) => Math.round(n * 100) / 100;

/** Saldo de uma cliente: positivo = crédito a favor, negativo = ela deve. */
export function clientBalance(entries: BalanceEntry[], clientId: string): number {
  return round(entries.filter((e) => e.clientId === clientId).reduce((t, e) => t + e.amount, 0));
}

/** Saldo de cada cliente que não está zerado. */
export function balancesByClient(entries: BalanceEntry[]): Map<string, number> {
  const map = new Map<string, number>();
  for (const e of entries) map.set(e.clientId, round((map.get(e.clientId) ?? 0) + e.amount));
  for (const [id, v] of map) if (Math.abs(v) < 0.005) map.delete(id);
  return map;
}

/** Totais para o Financeiro: quanto as clientes devem e quanto têm de crédito. */
export function balanceTotals(entries: BalanceEntry[]): { toReceive: number; credits: number } {
  let toReceive = 0;
  let credits = 0;
  for (const v of balancesByClient(entries).values()) {
    if (v < 0) toReceive += -v;
    else credits += v;
  }
  return { toReceive: round(toReceive), credits: round(credits) };
}

export const balanceKindLabels: Record<BalanceKind, string> = {
  credito: 'Crédito guardado',
  divida: 'Ficou devendo',
  uso_credito: 'Crédito usado',
  pagamento: 'Pagamento recebido',
  pacote: 'Parcela do pacote',
};

// ---------------------------------------------------------------------
// Valores a receber com data prevista (parcelas de pacote e "fica devendo")
// ---------------------------------------------------------------------

/** 'YYYY-MM-DD' → Date no dia local (new Date('2027-01-10') cairia no dia anterior no Brasil). */
export function dueToDate(iso: string): Date {
  const [y, m, d] = iso.split('-').map(Number);
  return new Date(y, m - 1, d);
}

/** Date → 'YYYY-MM-DD' no dia local. */
export function dateToDue(d: Date): string {
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
}

/** Mesmo dia, n meses depois (31/01 + 1 mês = 28/02 ou 29/02). */
export function addMonths(d: Date, n: number): Date {
  const day = d.getDate();
  const r = new Date(d.getFullYear(), d.getMonth() + n, 1);
  const last = new Date(r.getFullYear(), r.getMonth() + 1, 0).getDate();
  r.setDate(Math.min(day, last));
  return r;
}

/** Divide um valor em parcelas mensais; os centavos que sobram vão na primeira. */
export function splitInstallments(total: number, count: number, firstDue: Date): { amount: number; dueDate: string }[] {
  const n = Math.max(1, Math.floor(count));
  const cents = Math.round(total * 100);
  const base = Math.floor(cents / n);
  return Array.from({ length: n }, (_, i) => ({
    amount: (base + (i === 0 ? cents - base * n : 0)) / 100,
    dueDate: dateToDue(addMonths(firstDue, i)),
  }));
}

const DEBT_KINDS: BalanceKind[] = ['divida', 'pacote'];

export interface OpenItem {
  /** Movimento de dívida/parcela (ausente no ajuste de crédito desfeito) */
  entry?: BalanceEntry;
  clientId: string;
  /** Valor original da dívida/parcela */
  amount: number;
  /** Quanto ainda falta receber */
  open: number;
  dueDate?: string;
}

/**
 * Dívidas e parcelas de uma cliente, com quanto falta de cada uma.
 * Os pagamentos (e o crédito guardado) quitam primeiro as que têm data prevista, da mais
 * próxima para a mais distante; as sem data vêm depois, da mais antiga para a mais nova.
 * A soma do que falta é sempre igual ao que ela deve no saldo.
 */
export function clientOpenItems(entries: BalanceEntry[], clientId: string): OpenItem[] {
  const mine = entries.filter((e) => e.clientId === clientId);
  const debts = mine
    .filter((e) => DEBT_KINDS.includes(e.kind))
    .sort((a, b) => {
      if (!!a.dueDate !== !!b.dueDate) return a.dueDate ? -1 : 1;
      return (
        (a.dueDate ?? '').localeCompare(b.dueDate ?? '') ||
        a.occurredAt.localeCompare(b.occurredAt) ||
        a.id.localeCompare(b.id)
      );
    });
  // Dinheiro e crédito disponíveis para quitar (pagamentos + crédito guardado − crédito usado)
  let pool = round(mine.filter((e) => !DEBT_KINDS.includes(e.kind)).reduce((t, e) => t + e.amount, 0));
  const items: OpenItem[] = [];
  // Crédito desfeito depois de usado: vira um valor a receber sem data (no fim da lista)
  const undone = pool < 0 ? -pool : 0;
  pool = Math.max(pool, 0);
  for (const e of debts) {
    const amount = round(-e.amount);
    const paid = Math.min(pool, amount);
    pool = round(pool - paid);
    items.push({ entry: e, clientId, amount, open: round(amount - paid), dueDate: e.dueDate });
  }
  if (undone) items.push({ clientId, amount: undone, open: undone });
  return items.filter((i) => i.open > 0.004);
}

/** Tudo o que falta receber, de todas as clientes. */
export function allOpenItems(entries: BalanceEntry[]): OpenItem[] {
  const ids = [...new Set(entries.map((e) => e.clientId))];
  return ids.flatMap((id) => clientOpenItems(entries, id));
}

export type DueGroup = 'atrasado' | 'semana' | 'adiante' | 'sem_data';

/** Atrasado (data já passou), esta semana (até 7 dias), mais adiante, ou sem data. */
export function dueGroup(dueDate: string | undefined, today: Date): DueGroup {
  if (!dueDate) return 'sem_data';
  const t = dateToDue(today);
  if (dueDate < t) return 'atrasado';
  const week = new Date(today.getFullYear(), today.getMonth(), today.getDate() + 7);
  return dueDate <= dateToDue(week) ? 'semana' : 'adiante';
}

/** Parcelas de um pacote: total a receber, quanto já foi pago delas e quanto falta. */
export function packageReceivable(
  entries: BalanceEntry[],
  pkg: { id: string; clientId: string },
): { total: number; open: number; paid: number; next?: OpenItem } {
  const parcels = entries.filter((e) => e.clientPackageId === pkg.id && e.kind === 'pacote');
  const total = round(parcels.reduce((t, e) => t - e.amount, 0));
  const items = clientOpenItems(entries, pkg.clientId).filter((i) => i.entry?.clientPackageId === pkg.id);
  const open = round(items.reduce((t, i) => t + i.open, 0));
  return { total, open, paid: round(total - open), next: items[0] };
}
