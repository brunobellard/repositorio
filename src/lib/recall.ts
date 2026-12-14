// Retorno de clientes ("Para chamar de volta") e aniversariantes do mês.
import { clientTemplates } from '@/data/mock';
import { startOfDay } from '@/lib/dates';
import { formatAddress } from '@/lib/hours';
import type { Appointment, Client, ClientHistory, MessageKind, MessageTemplate, Profile } from '@/types';

export interface RecallInfo {
  client: Client;
  /** Dias desde o último atendimento concluído */
  days: number;
  lastService: string;
  lastAt: string;
}

/**
 * Clientes cujo último atendimento concluído foi há mais de `recallDays` dias
 * e que não têm nenhum horário futuro marcado. Mais antigas primeiro.
 */
export function clientsToRecall(
  clients: Client[],
  appointments: Appointment[],
  recallDays: number,
  now = new Date(),
  /**
   * Resumo de todo o histórico (store.clientHistory). O app carrega só os últimos 12 meses:
   * sem o resumo, quem não volta há mais de 12 meses nem aparecia na lista.
   */
  history: Record<string, ClientHistory> = {},
): RecallInfo[] {
  const today = startOfDay(now).getTime();
  const nowIso = now.toISOString();
  const result: RecallInfo[] = [];
  for (const client of clients) {
    if (client.removed) continue; // removida: só histórico, não se chama de volta
    const mine = appointments.filter((a) => a.clientId === client.id);
    const hasFuture = mine.some(
      (a) => a.startsAt >= nowIso && (a.status === 'pendente' || a.status === 'confirmado'),
    );
    if (hasFuture) continue;
    const loaded = mine
      .filter((a) => a.status === 'concluido')
      .sort((a, b) => b.startsAt.localeCompare(a.startsAt))[0];
    const older = history[client.id];
    // O mais recente entre o que está carregado e o resumo do banco
    const last =
      loaded && (!older?.lastDoneAt || loaded.startsAt >= older.lastDoneAt)
        ? { at: loaded.startsAt, service: loaded.services.map((s) => s.name).join(' + ') }
        : older?.lastDoneAt
          ? { at: older.lastDoneAt, service: older.lastService ?? '' }
          : undefined;
    if (!last) continue;
    const days = Math.floor((today - startOfDay(new Date(last.at)).getTime()) / 86_400_000);
    if (days <= recallDays) continue;
    result.push({ client, days, lastService: last.service, lastAt: last.at });
  }
  return result.sort((a, b) => b.days - a.days);
}

export interface BirthdayInfo {
  client: Client;
  day: number;
  /** Idade que completa este ano (se o ano de nascimento for conhecido) */
  age?: number;
  isToday: boolean;
  isPast: boolean;
}

/** Aniversariantes do mês atual, em ordem de dia. */
export function birthdaysThisMonth(clients: Client[], now = new Date()): BirthdayInfo[] {
  const month = now.getMonth() + 1;
  return clients
    .filter((c) => c.birthDate && Number(c.birthDate.slice(5, 7)) === month)
    .map((c) => {
      const [y, , d] = c.birthDate!.split('-').map(Number);
      return {
        client: c,
        day: d,
        age: y > 1900 ? now.getFullYear() - y : undefined,
        isToday: d === now.getDate(),
        isPast: d < now.getDate(),
      };
    })
    .sort((a, b) => a.day - b.day);
}

export interface UpcomingBirthday {
  client: Client;
  /** Data do aniversário neste ciclo (hoje ou nos próximos dias) */
  date: Date;
  /** 0 = hoje, 1 = amanhã… */
  inDays: number;
  /** Idade que completa (se o ano de nascimento for conhecido) */
  age?: number;
}

/** Aniversariantes de hoje e dos próximos dias (padrão: 7 dias, contando hoje), mesmo virando o mês ou o ano. */
export function upcomingBirthdays(clients: Client[], now = new Date(), days = 7): UpcomingBirthday[] {
  const today = new Date(now.getFullYear(), now.getMonth(), now.getDate());
  const out: UpcomingBirthday[] = [];
  for (const c of clients) {
    if (!c.birthDate) continue;
    const [y, m, d] = c.birthDate.split('-').map(Number);
    if (!m || !d) continue;
    let date = new Date(today.getFullYear(), m - 1, d);
    if (date < today) date = new Date(today.getFullYear() + 1, m - 1, d);
    const inDays = Math.round((date.getTime() - today.getTime()) / 86_400_000);
    if (inDays >= days) continue;
    out.push({ client: c, date, inDays, age: y > 1900 ? date.getFullYear() - y : undefined });
  }
  return out.sort((a, b) => a.inDays - b.inDays || a.client.name.localeCompare(b.client.name));
}

/** Modelo salvo pela profissional ou, se ainda não existir, o padrão. */
export function templateFor(kind: MessageKind, templates: MessageTemplate[]): MessageTemplate {
  return (
    templates.find((t) => t.channel === 'whatsapp' && t.kind === kind) ??
    clientTemplates.find((t) => t.kind === kind)!
  );
}

/** Preenche {nome} {dias} {ultimo_servico} {estudio} {endereco} {instagram} */
export function fillClientMessage(
  body: string,
  client: Client,
  profile: Profile,
  extra: { dias?: number; ultimo_servico?: string } = {},
): string {
  const vars: Record<string, string> = {
    nome: client.name.split(' ')[0],
    dias: extra.dias !== undefined ? String(extra.dias) : '',
    ultimo_servico: extra.ultimo_servico?.toLowerCase() ?? 'atendimento',
    estudio: profile.businessName,
    endereco: formatAddress(profile),
    instagram: profile.instagram ? `@${profile.instagram}` : '',
  };
  return body.replace(/\{(\w+)\}/g, (m, k: string) => (k in vars ? vars[k] : m));
}

/**
 * Última visita (atendimento concluído antes de `nowIso`) de cada cliente, numa só passada.
 * A lista de Clientes antes procurava em todos os atendimentos para cada linha, a cada letra digitada.
 */
export function lastVisitByClient(appointments: Appointment[], nowIso: string): Map<string, string> {
  const last = new Map<string, string>();
  for (const a of appointments) {
    if (a.status !== 'concluido' || a.startsAt >= nowIso) continue;
    const prev = last.get(a.clientId);
    if (!prev || a.startsAt > prev) last.set(a.clientId, a.startsAt);
  }
  return last;
}
