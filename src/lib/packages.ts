// Regras de pacotes pré-pagos e taxas de pagamento.
import { effectivePlan, planHas } from '@/constants/plans';
import { startOfDay } from '@/lib/dates';
import type { Appointment, ClientPackage, PaymentFees, PaymentMethod, Profile } from '@/types';

const NO_FEES: PaymentFees = { debit: 0, credit: 0, pix: 0, cash: 0 };

/** Taxas que valem agora: sem o plano com "Taxas de cartão" (ex: depois de baixar para o Free), nada é descontado. */
export function activeFees(
  profile: Pick<Profile, 'paymentFees' | 'planTier' | 'subscriptionStatus' | 'trialEndsAt'>,
): PaymentFees {
  return planHas(effectivePlan(profile), 'cardFees') ? profile.paymentFees : NO_FEES;
}

/** Chave do JSON de taxas para cada forma de pagamento */
export const FEE_KEY: Record<PaymentMethod, keyof PaymentFees> = {
  debito: 'debit',
  credito: 'credit',
  pix: 'pix',
  dinheiro: 'cash',
};

/** Taxa em R$ (mesma conta feita no banco ao gravar a transação). */
export function feeFor(amount: number, method: PaymentMethod, fees: PaymentFees): number {
  return Math.round(amount * (fees[FEE_KEY[method]] ?? 0)) / 100;
}

export function isExpired(pkg: ClientPackage, now = new Date()): boolean {
  if (!pkg.expiresAt) return false;
  const [y, m, d] = pkg.expiresAt.split('-').map(Number);
  return startOfDay(now) > new Date(y, m - 1, d);
}

/** Sessões já agendadas com este pacote que ainda não foram concluídas nem canceladas. */
export function scheduledSessions(pkg: ClientPackage, appointments: Appointment[]): number {
  return appointments.filter(
    (a) => a.clientPackageId === pkg.id && a.status !== 'concluido' && a.status !== 'cancelado',
  ).length;
}

/** Créditos que ainda podem ser agendados (descontando as sessões já marcadas). */
export function availableCredits(pkg: ClientPackage, appointments: Appointment[]): number {
  return Math.max(0, pkg.totalSessions - pkg.usedSessions - scheduledSessions(pkg, appointments));
}

/** O atendimento com estes serviços tem todos os serviços do pacote? (eles andam juntos) */
export function coversPackage(pkg: ClientPackage, serviceIds: string[]): boolean {
  const ids = pkg.serviceIds ?? [];
  return ids.length > 0 && ids.every((id) => serviceIds.includes(id));
}

/** Nomes dos serviços do pacote, ex: "Manicure + Pedicure". */
export function packageServicesLabel(pkg: ClientPackage, services: { id: string; name: string }[]): string {
  return (pkg.serviceIds ?? []).map((id) => services.find((s) => s.id === id)?.name ?? 'Serviço').join(' + ');
}

/** Pacotes da cliente que podem pagar este atendimento agora. */
export function usablePackages(
  clientId: string | undefined,
  serviceIds: string[],
  packages: ClientPackage[],
  appointments: Appointment[],
): ClientPackage[] {
  if (!clientId) return [];
  return packages.filter(
    (p) =>
      p.clientId === clientId &&
      p.status === 'active' &&
      coversPackage(p, serviceIds) &&
      !isExpired(p) &&
      availableCredits(p, appointments) > 0,
  );
}

/**
 * Serviços dos pacotes da cliente que ainda têm sessões para agendar (BUG-026).
 * Mesmo desativado ou excluído, o serviço de um pacote pago continua disponível para ela.
 */
export function packageServiceIds(
  clientId: string | undefined,
  packages: ClientPackage[],
  appointments: Appointment[],
): Set<string> {
  if (!clientId) return new Set();
  return new Set(
    packages
      .filter((p) => p.clientId === clientId && p.status === 'active' && !isExpired(p) && availableCredits(p, appointments) > 0)
      .flatMap((p) => p.serviceIds ?? []),
  );
}

/**
 * Quanto do atendimento o pacote já pagou: o preço de UMA sessão de cada serviço do pacote.
 * Outros serviços do mesmo horário e a taxa de deslocamento continuam sendo cobrados.
 * (Mesma conta feita no banco ao concluir.)
 */
export function packageCovered(appt: Appointment, packages: ClientPackage[]): number {
  if (!appt.clientPackageId) return 0;
  const pkg = packages.find((p) => p.id === appt.clientPackageId);
  if (!pkg) return 0;
  const covered = appt.services.filter((s) => (pkg.serviceIds ?? []).includes(s.serviceId)).reduce((t, s) => t + s.price, 0);
  return Math.min(appt.totalPrice, covered);
}

/** Valor que ainda falta receber neste atendimento (total menos o que o pacote cobre). */
export function amountDue(appt: Appointment, packages: ClientPackage[]): number {
  return Math.max(0, Math.round((appt.totalPrice - packageCovered(appt, packages)) * 100) / 100);
}
