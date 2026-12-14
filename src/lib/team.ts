// Equipe (plano Empresarial): a dona é a titular (sem registro) e as profissionais ficam em `professionals`.
import type { Appointment, BusinessHours, Professional, ScheduleBlock } from '@/types';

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
