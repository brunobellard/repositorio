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
};
