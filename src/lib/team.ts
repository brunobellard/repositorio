// Equipe (plano Empresarial): a dona é a titular (sem registro) e as profissionais ficam em `professionals`.
import type { Appointment, BusinessHours, Professional, ScheduleBlock, Transaction } from '@/types';

/** Cores para marcar as profissionais na agenda */
export const PROFESSIONAL_COLORS = ['#8B7AA8', '#6B8E78', '#C08497', '#B56555', '#5B8DB8', '#A68A64', '#D08C3A', '#4F9D9A'];

/** Profissionais que podem receber atendimentos novos */
export const activeProfessionals = (list: Professional[]) => list.filter((p) => p.isActive);

/** Nome de quem atende: a profissional ou a titular (a dona) */
export function professionalLabel(
  id: string | undefined,
  professionals: Professional[],
  ownerName: string,
): string {
  if (!id) return ownerName.trim() ? `${ownerName.trim().split(/\s+/)[0]} (você)` : 'Você';
  return professionals.find((p) => p.id === id)?.name ?? 'Profissional removida';
}

/** A profissional faz todos estes serviços? (sem lista = faz todos) */
export function doesServices(p: Professional | undefined, serviceIds: string[]): boolean {
  if (!p?.serviceIds?.length) return true;
  return serviceIds.every((id) => p.serviceIds!.includes(id));
}

/** Filtro da Agenda: 'all' = todas; '' = a titular; senão o id da profissional */
export type AgendaFilter = 'all' | string;

export function matchesFilter(a: Pick<Appointment, 'professionalId'>, filter: AgendaFilter): boolean {
  if (filter === 'all') return true;
  return (a.professionalId ?? '') === filter;
}

/** Expediente de quem atende: o próprio da profissional ou, sem ele, o do estúdio. */
export function hoursOf(
  professionalId: string | undefined,
  professionals: Professional[],
  studioHours: BusinessHours[],
): BusinessHours[] {
  if (!professionalId) return studioHours;
  const own = professionals.find((p) => p.id === professionalId)?.hours;
  return own?.length ? own : studioHours;
}

/** A folga/bloqueio vale para esta pessoa? (vazio = a titular) */
export function blockAppliesTo(b: ScheduleBlock, professionalId: string | undefined): boolean {
  if (b.professionalId) return b.professionalId === professionalId;
  if (b.ownerOnly) return !professionalId;
  return true; // todo o estúdio
}

/** Folgas e bloqueios de quem atende (os do estúdio todo e os dela). */
export const blocksOf = (blocks: ScheduleBlock[], professionalId: string | undefined) =>
  blocks.filter((b) => blockAppliesTo(b, professionalId));

/** Para quem vale a folga, em texto curto (só quando o estúdio tem equipe) */
export function blockTargetLabel(b: ScheduleBlock, professionals: Professional[], ownerName: string): string {
  if (b.professionalId) return professionals.find((p) => p.id === b.professionalId)?.name ?? 'Profissional';
  if (b.ownerOnly) return professionalLabel(undefined, professionals, ownerName);
  return 'Todo o estúdio';
}

export interface CommissionRow {
  /** Vazio = a titular */
  professionalId?: string;
  name: string;
  color: string;
  /** Atendimentos concluídos no período */
  served: number;
  /** Valor dos serviços (sem deslocamento) */
  revenue: number;
  percent: number;
  commission: number;
  /** Comissão já paga no período */
  paid: number;
  /** Falta pagar (nunca negativo) */
  due: number;
}

const cents = (v: number) => Math.round(v * 100) / 100;

/**
 * Comissões do período: por pessoa, os atendimentos concluídos (pela data do atendimento), o valor dos
 * serviços sem a taxa de deslocamento, a comissão e o que já foi pago (despesas ligadas a ela no período).
 * A titular entra só com o faturamento (não tem comissão). Quem não atendeu nem recebeu fica de fora,
 * exceto as profissionais ativas.
 */
export function commissionReport(
  appointments: Appointment[],
  transactions: Transaction[],
  professionals: Professional[],
  ownerLabel: string,
  ownerColor: string,
  from: Date,
  to: Date,
): CommissionRow[] {
  const inPeriod = (iso: string) => {
    const d = new Date(iso);
    return d >= from && d < to;
  };
  const done = appointments.filter((a) => a.status === 'concluido' && inPeriod(a.startsAt));
  const row = (pid: string | undefined, name: string, color: string, percent: number): CommissionRow => {
    const mine = done.filter((a) => (a.professionalId ?? undefined) === pid);
    const revenue = cents(mine.reduce((s, a) => s + Math.max(0, a.totalPrice - (a.travelFee ?? 0)), 0));
    const commission = pid ? cents((revenue * percent) / 100) : 0;
    const paid = pid
      ? cents(
          transactions
            .filter((t) => t.type === 'despesa' && t.professionalId === pid && inPeriod(t.occurredAt))
            .reduce((s, t) => s + t.amount, 0),
        )
      : 0;
    return { professionalId: pid, name, color, served: mine.length, revenue, percent, commission, paid, due: Math.max(0, cents(commission - paid)) };
  };
  const rows = [row(undefined, ownerLabel, ownerColor, 0)];
  for (const p of [...professionals].sort((a, b) => a.position - b.position || a.name.localeCompare(b.name))) {
    const r = row(p.id, p.name, p.color, p.commissionPercent ?? 0);
    if (p.isActive || r.served || r.paid) rows.push(r);
  }
  return rows;
}
