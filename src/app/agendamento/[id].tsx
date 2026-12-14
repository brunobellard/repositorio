import Ionicons from '@expo/vector-icons/Ionicons';
import { router, useLocalSearchParams } from 'expo-router';
import { useEffect, useState } from 'react';
import * as Haptics from 'expo-haptics';
import { ActivityIndicator, Linking, Platform, Pressable, ScrollView, Text, TextInput, View } from 'react-native';

import { DueDatePicker } from '@/components/payment-date';
import { SeriesScopeSheet } from '@/components/sheet';
import { MissingItem } from '@/components/missing-item';
import { Avatar, Button, Card, Chip, SectionLabel, StatusPill } from '@/components/ui';
import {
  describeRRule,
  hasOpenSiblings,
  isOpenEnded,
  rruleUntil,
  type SeriesScope,
  seriesTargets,
  sessionPosition,
} from '@/lib/recurrence';
import { useStore } from '@/data/store';
import { EMAIL_SENDING_ENABLED } from '@/constants/plans';
import { usePlanAccess } from '@/hooks/usePlanAccess';
import { requireFeature } from '@/lib/upgrade';
import { showToast } from '@/components/toast';
import { track } from '@/lib/analytics';
import { confirmAction, notify } from '@/lib/confirm';
import { amountDue, availableCredits, packageCovered } from '@/lib/packages';
import { clientBalance, clientOpenItems, dateToDue } from '@/lib/balance';
import { formatDateShort, formatDayTitle, formatDuration, formatTime, isSameDay, startOfDay } from '@/lib/dates';
import { formatBRL, formatPhone, maskBRL } from '@/lib/format';
import { professionalLabel } from '@/lib/team';
import { buildVars, composeEmailHtml, emailProvider, fillTemplate, sendWhatsApp } from '@/services/messaging';
import { colors, paymentLabels, statusInfo } from '@/theme/colors';
import type { AppointmentStatus, PaymentMethod } from '@/types';

// Cancelar fica à parte, no fim da tela (longe dos status positivos: UX-02)
const STATUSES: AppointmentStatus[] = ['pendente', 'confirmado', 'concluido'];
const METHODS: PaymentMethod[] = ['pix', 'credito', 'debito', 'dinheiro'];
/** Chamado só no toque (fora da renderização): o horário ainda não chegou? */
const notStartedYet = (start: Date) => start.getTime() > Date.now();

/** Roda uma ação uma vez, ao aparecer (?acao= vindo do painel da Agenda no computador). */
function RunOnce({ run }: { run: () => void }) {
  // eslint-disable-next-line react-hooks/exhaustive-deps -- só ao montar
  useEffect(() => run(), []);
  return null;
}

export default function AgendamentoDetalhe() {
  const { id, acao } = useLocalSearchParams<{ id: string; acao?: string }>();
  // ?acao=concluir|cancelar: o painel da Agenda (computador) abre direto no fluxo de concluir ou de cancelar
  const [acaoDone, setAcaoDone] = useState(false);
  const {
    appointments,
    clients,
    templates,
    profile,
    transactions,
    setAppointmentStatus,
    completeAppointment,
    cancelAppointments,
    closeOpenSeries,
    packages,
    balanceEntries,
    professionals,
  } = useStore();
  const access = usePlanAccess();
  const [askPayment, setAskPayment] = useState(false);
  // Valor recebido de fato (desconto, acréscimo, gorjeta); null = o valor devido
  const [received, setReceived] = useState<number | null>(null);
  // Usar o crédito da cliente para pagar (parte ou tudo)
  const [useCredit, setUseCredit] = useState(false);
  // Diferença entre o recebido e o valor: null = gorjeta/desconto; 'credito' = guardar; 'divida' = fica devendo
  const [leftover, setLeftover] = useState<'credito' | 'divida' | null>(null);
  // "Fica devendo": data prevista para receber (opcional)
  const [debtDue, setDebtDue] = useState<Date | null>(null);
  const [askCancelScope, setAskCancelScope] = useState(false);
  // Forma de pagamento sendo processada ('pacote' para sessão de pacote): trava toques repetidos
  const [completing, setCompleting] = useState<PaymentMethod | 'pacote' | null>(null);

  const appt = appointments.find((a) => a.id === id);
  const client = clients.find((c) => c.id === appt?.clientId);
  if (!appt || !client) {
    return (
      // UX-15: na web os dados chegam 1–2 s depois de abrir o link; antes a tela ficava em branco
      <MissingItem loadingText="Carregando agendamento…" missingText="Agendamento não encontrado." />
    );
  }

  const start = new Date(appt.startsAt);
  const duration = appt.services.reduce((t, s) => t + s.durationMin, 0);
  const income = transactions.find((t) => t.appointmentId === appt.id);
  const pkg = packages.find((p) => p.id === appt.clientPackageId);
  // Mesmo resumo da ficha da cliente: usadas, agendadas (inclui esta) e quantas ainda dá para agendar
  const pkgSummary = (() => {
    if (!pkg) return '';
    const left = pkg.totalSessions - pkg.usedSessions;
    const credits = availableCredits(pkg, appointments);
    const scheduled = Math.max(0, left - credits);
    return [
      `${pkg.usedSessions} de ${pkg.totalSessions} sessões usadas`,
      scheduled ? `${scheduled} agendada${scheduled > 1 ? 's' : ''}` : '',
      `${credits} para agendar`,
    ]
      .filter(Boolean)
      .join(' · ');
  })();
  // O pacote paga uma sessão do serviço dele; outros serviços e o deslocamento são cobrados à parte
  const covered = packageCovered(appt, packages);
  const due = amountDue(appt, packages);
  // Saldo da cliente: crédito disponível (a favor) ou o que ela já deve
  const balance = clientBalance(balanceEntries, appt.clientId);
  const apptBalance = balanceEntries.filter((e) => e.appointmentId === appt.id);
  // De onde vem o que ela já deve: parcelas de pacote, outros atendimentos ou os dois
  const priorOpen = balance < 0 ? clientOpenItems(balanceEntries, appt.clientId) : [];
  const owesPackage = priorOpen.some((i) => i.entry?.kind === 'pacote');
  const owesOther = priorOpen.some((i) => i.entry?.kind !== 'pacote');
  const owesFrom =
    owesPackage && owesOther ? 'de atendimentos e parcelas de pacote' : owesPackage ? 'de parcelas de pacote' : 'de outros atendimentos';
  const creditUsed = useCredit ? Math.min(Math.max(balance, 0), due) : 0;
  const toPay = Math.round((due - creditUsed) * 100) / 100;
  const paidNow = received ?? toPay;
  const diff = Math.round((paidNow - toPay) * 100) / 100;
  const leftoverMode = diff > 0 ? (leftover === 'credito' ? 'credito' : null) : diff < 0 ? (leftover === 'divida' ? 'divida' : null) : null;

  /** Conclui uma vez só (trava toques repetidos) e vibra de leve ao terminar. */
  async function finish(method?: PaymentMethod) {
    if (completing) return;
    setCompleting(method ?? 'pacote');
    // Sem mudança no valor e sem crédito, o banco usa o que faltava pagar (mesma regra de antes)
    const ok = await completeAppointment(
      appt!.id,
      paidNow > 0 ? method : undefined,
      received !== null || creditUsed > 0 ? paidNow : undefined,
      creditUsed > 0 || leftoverMode
        ? {
            creditUsed,
            leftover: leftoverMode ?? undefined,
            dueDate: leftoverMode === 'divida' && debtDue ? dateToDue(debtDue) : undefined,
          }
        : undefined,
    );
    setCompleting(null);
    if (!ok) return;
    track('appointment_completed', {
      method: method ?? (appt!.clientPackageId ? 'pacote' : 'sem_cobranca'),
      package: !!appt!.clientPackageId,
      credit_used: creditUsed > 0,
      leftover: leftoverMode ?? 'nenhum',
      minutes_after_end: Math.round((new Date().getTime() - new Date(appt!.endsAt).getTime()) / 60_000),
    });
    setAskPayment(false);
    if (Platform.OS !== 'web') Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success).catch(() => {});
  }

  function onStatus(s: AppointmentStatus) {
    if (completing) return;
    // Reativar ou concluir uma sessão de pacote cancelada: só se o pacote ainda tiver sessão livre
    if (appt!.status === 'cancelado' && s !== 'cancelado' && pkg && availableCredits(pkg, appointments) < 1) {
      notify(
        'Pacote sem sessões livres',
        `Todas as sessões de "${pkg.name}" já foram usadas ou estão agendadas. Para atender, crie um novo agendamento sem o pacote ou aumente as sessões do pacote.`,
      );
      return;
    }
    if (s === 'concluido') {
      if (appt!.status === 'concluido') return;
      // Pacote cobre tudo: conclui direto e dá baixa no crédito. Sobrou valor: pergunta a forma de pagamento
      const proceed = () => (appt!.clientPackageId && due === 0 ? finish() : setAskPayment(true));
      // Atendimento que ainda não começou: confirma antes (a receita entra no Financeiro com a data de hoje)
      if (notStartedYet(start)) {
        const when = `${formatDayTitle(start).toLowerCase()} às ${formatTime(start)}`;
        confirmAction(
          'Concluir antes do horário?',
          `Este atendimento está marcado para ${when}. Ao concluir agora, ${appt!.clientPackageId && due === 0 ? 'a sessão do pacote é descontada' : 'a receita entra no Financeiro'} com a data de hoje.`,
          proceed,
          'Concluir mesmo assim',
        );
        return;
      }
      proceed();
      return;
    }
    setAskPayment(false);
    if (s === appt!.status) return;
    // Desfazer uma conclusão apaga a receita do Financeiro (e devolve o crédito do pacote): confirma antes
    if (appt!.status === 'concluido') {
      const undo = [
        income ? `a receita de ${formatBRL(income.amount)} sai do Financeiro` : '',
        pkg ? 'a sessão volta para o saldo do pacote' : '',
      ].filter(Boolean);
      // Crédito guardado, crédito usado e dívida deste atendimento são desfeitos: mostra como fica o saldo
      // (se o crédito guardado aqui já foi usado em outro atendimento, a cliente passa a dever)
      const net = Math.round(apptBalance.reduce((t, e) => t + e.amount, 0) * 100) / 100;
      const after = Math.round((balance - net) * 100) / 100;
      const afterText =
        after < 0
          ? `A cliente passa a dever ${formatBRL(-after)}`
          : after > 0
            ? `A cliente fica com ${formatBRL(after)} de crédito`
            : 'O saldo da cliente fica zerado';
      const nowText =
        balance < 0 ? `hoje deve ${formatBRL(-balance)}` : balance > 0 ? `hoje tem ${formatBRL(balance)} de crédito` : 'hoje está zerado';
      const balanceNote = net !== 0 ? ` ${afterText} (${nowText}).` : '';
      confirmAction(
        'Desfazer a conclusão?',
        (undo.length
          ? `O atendimento deixa de estar concluído e ${undo.join(' e ')}.`
          : 'O atendimento deixa de estar concluído.') + balanceNote,
        () => changeStatus(s),
        'Desfazer',
      );
      return;
    }
    changeStatus(s);
  }

  function changeStatus(s: Exclude<AppointmentStatus, 'concluido'>) {
    // Cancelar uma sessão de série: pergunta se cancela também as próximas
    if (s === 'cancelado' && appt!.status !== 'cancelado' && hasOpenSiblings(appt!, appointments)) {
      setAskCancelScope(true);
      return;
    }
    if (s === 'cancelado') {
      cancelOne();
      return;
    }
    setAppointmentStatus(appt!.id, s);
  }

  /** Cancela este atendimento e oferece "Desfazer" por alguns segundos (UX-02). */
  async function cancelOne() {
    const before = appt!.status;
    const ok = await setAppointmentStatus(appt!.id, 'cancelado');
    if (!ok) return;
    const when = `${formatDayTitle(start).toLowerCase()} às ${formatTime(start)}`;
    showToast(
      'Atendimento cancelado',
      `${client!.name.split(' ')[0]} · ${when}`,
      'info',
      before === 'pendente' || before === 'confirmado'
        ? {
            label: 'Desfazer',
            onPress: () => {
              track('appointment_status_reverted', { from: 'cancelado', to: before, via: 'undo' });
              setAppointmentStatus(appt!.id, before);
            },
          }
        : undefined,
    );
  }

  function askCancel() {
    if (completing) return;
    setAskPayment(false);
    // Desfazer uma conclusão continua pedindo confirmação (tira a receita do Financeiro)
    if (appt!.status === 'concluido') return onStatus('cancelado');
    changeStatus('cancelado');
  }

  async function cancelSeries(scope: SeriesScope) {
    setAskCancelScope(false);
    if (scope === 'one') return cancelOne();
    // Sessão concluída (desfazendo a conclusão): a série em lote não mexe em concluídas, então
    // esta é cancelada à parte (tira a receita e devolve o crédito), junto com as próximas
    const self = appt!.status === 'concluido';
    if (self) await setAppointmentStatus(appt!.id, 'cancelado');
    const ids = seriesTargets(appt!, appointments, scope).filter((x) => x !== appt!.id || !self);
    const ok = ids.length ? await cancelAppointments(ids) : true;
    // Série sem fim: cancelar "este e os próximos" (ou todos) encerra a série; o app não cria mais sessões
    if (ok && appt!.recurrenceGroupId && isOpenEnded(appt!.recurrenceRule)) {
      await closeOpenSeries(appt!.recurrenceGroupId, scope === 'all' ? new Date(0) : new Date(appt!.startsAt));
    }
    const total = ids.length + (self ? 1 : 0);
    if (ok) notify('Sessões canceladas', `${total} ${total === 1 ? 'sessão cancelada' : 'sessões canceladas'}.`);
  }
  // Na escolha "este e os próximos"/"todos", conta também a sessão concluída que está sendo desfeita
  const selfExtra = appt.status === 'concluido' ? 1 : 0;

  const editable = appt.status !== 'concluido' && appt.status !== 'cancelado';
  // "Ação do momento" (UX-01/UX-07): pedido online pendente → confirmar; já começou (ou passou) → concluir e receber
  const onlinePending = appt.source === 'online' && appt.status === 'pendente';
  const started = start.getTime() <= new Date().getTime();
  const primary = !editable
    ? null
    : onlinePending
      ? { title: 'Confirmar agendamento', icon: 'checkmark-circle-outline' as const, onPress: () => onStatus('confirmado') }
      : started
        ? {
            title: appt.clientPackageId && due === 0 ? 'Concluir sessão do pacote' : `Concluir e receber ${formatBRL(due)}`,
            icon: 'checkmark-done-outline' as const,
            onPress: () => onStatus('concluido'),
          }
        : null;
  const baseRepeat = describeRRule(appt.recurrenceRule, start);
  const until = rruleUntil(appt.recurrenceRule);
  const repeatLabel = !baseRepeat
    ? baseRepeat
    : isOpenEnded(appt.recurrenceRule)
      ? `${baseRepeat}, sem data para acabar`
      : until
        ? `${baseRepeat}, até ${formatDateShort(until)}/${until.getFullYear()}`
        : baseRepeat;
  const position = sessionPosition(appt, appointments);

  async function whatsapp(kind: 'lembrete' | 'confirmacao' | 'recibo') {
    const tpl = templates.find((t) => t.channel === 'whatsapp' && t.kind === kind)!;
    try {
      await sendWhatsApp(tpl, appt!, client!, profile, packages);
    } catch (e) {
      notify('Não foi possível abrir o WhatsApp', e instanceof Error ? e.message : undefined);
    }
  }

  async function email() {
    if (!requireFeature(access.hasAutoEmail, 'autoEmail')) return;
    if (!client!.email) {
      notify('Cliente sem e-mail', 'Cadastre um e-mail na ficha da cliente.');
      return;
    }
    const tpl = templates.find((t) => t.channel === 'email' && t.kind === 'confirmacao')!;
    const vars = buildVars(appt!, client!, profile, packages);
    await emailProvider.send(
      client!.email,
      fillTemplate(tpl.subject ?? '', vars),
      composeEmailHtml(profile, fillTemplate(tpl.body, vars)),
    );
    notify('E-mail enviado', client!.email);
  }

  return (
    <ScrollView className="flex-1 bg-bg" contentContainerStyle={{ padding: 20, paddingBottom: 48 }}>
      {/* Cliente */}
      <Pressable accessibilityRole="button"
        onPress={() => router.push({ pathname: '/clientes/[id]', params: { id: client.id } })}
        className="flex-row items-center">
        <Avatar name={client.name} size={52} />
        <View className="ml-3 flex-1">
          <Text className="text-xl font-bold text-ink">{client.name}</Text>
          <Text className="text-[13px] text-muted">{formatPhone(client.whatsapp)}</Text>
        </View>
        <Ionicons name="chevron-forward" size={18} color={colors.muted} />
      </Pressable>

      {/* Resumo */}
      <Card className="mt-5">
        <View className="flex-row items-center justify-between">
          <View>
            <Text className="text-[15px] font-semibold text-ink">{formatDayTitle(start)}</Text>
            <Text className="text-[13px] text-muted">
              {formatTime(start)} – {formatTime(appt.endsAt)}
              {isSameDay(start, new Date(appt.endsAt)) ? '' : ' do dia seguinte'} · {formatDuration(duration)}
            </Text>
          </View>
          <StatusPill status={appt.status} size="md" />
        </View>
        {appt.source === 'online' ? (
          <View className="mt-3 flex-row items-center rounded-xl bg-bg px-3 py-2">
            <Ionicons name="globe-outline" size={15} color={colors.primaryDark} />
            <Text className="ml-2 flex-1 text-[13px] text-ink">
              Agendado pela cliente no link online
              {appt.status === 'pendente' ? ' · confirme abaixo' : ''}
            </Text>
          </View>
        ) : null}
        {pkg ? (
          <View className="mt-3 flex-row items-center rounded-xl bg-status-confirmado-bg px-3 py-2">
            <Ionicons name="ticket-outline" size={15} color={statusInfo.confirmado.color} />
            <Text className="ml-2 flex-1 text-[13px] text-status-confirmado">
              Pago com pacote · {pkg.name} · {pkg.usedSessions} de {pkg.totalSessions} usadas
            </Text>
          </View>
        ) : null}
        {appt.recurrenceGroupId ? (
          <View className="mt-3 flex-row items-center rounded-xl bg-primary-soft px-3 py-2">
            <Ionicons name="repeat" size={15} color={colors.primaryDark} />
            <Text className="ml-2 flex-1 text-[13px] text-primary-dark">
              {[repeatLabel ?? 'Agendamento recorrente', position].filter(Boolean).join(' · ')}
              {appt.isRecurrenceException ? ' · alterada nesta sessão' : ''}
            </Text>
          </View>
        ) : null}
        <View className="my-3 h-px bg-line" />
        {appt.services.map((s) => (
          <View key={s.serviceId} className="mb-1.5 flex-row justify-between">
            <Text className="text-[14px] text-ink">{s.name}</Text>
            <Text className="text-[14px] text-muted">{formatBRL(s.price)}</Text>
          </View>
        ))}
        {covered > 0 ? (
          <View className="mb-1.5 flex-row justify-between">
            <Text className="text-[14px] text-primary-dark">Crédito do pacote</Text>
            <Text className="text-[14px] text-primary-dark">− {formatBRL(covered)}</Text>
          </View>
        ) : null}
        {appt.travelFee ? (
          <View className="mb-1.5 flex-row justify-between">
            <Text className="text-[14px] text-ink">Taxa de deslocamento</Text>
            <Text className="text-[14px] text-muted">{formatBRL(appt.travelFee)}</Text>
          </View>
        ) : null}
        {appt.priceAdjustment ? (
          <View className="mb-1.5 flex-row justify-between">
            <Text className="text-[14px] text-ink">{appt.priceAdjustment > 0 ? 'Acréscimo' : 'Desconto'}</Text>
            <Text className="text-[14px] text-muted">
              {appt.priceAdjustment > 0 ? '+' : '−'} {formatBRL(Math.abs(appt.priceAdjustment))}
            </Text>
          </View>
        ) : null}
        <View className="mt-1.5 flex-row justify-between">
          <Text className="text-[15px] font-semibold text-ink">{appt.clientPackageId ? 'A receber' : 'Total'}</Text>
          <Text className="text-[15px] font-semibold text-ink">{formatBRL(due)}</Text>
        </View>
        {/* Concluído com valor diferente do combinado (desconto na hora, gorjeta, sem cobrança) */}
        {appt.status === 'concluido' && ((income?.amount ?? 0) !== due || apptBalance.length) ? (
          <View className="mt-1 flex-row justify-between">
            <Text className="text-[14px] text-primary-dark">Recebido</Text>
            <Text className="text-[14px] font-semibold text-primary-dark">
              {income ? formatBRL(income.amount) : apptBalance.length ? formatBRL(0) : 'Sem cobrança'}
            </Text>
          </View>
        ) : null}
        {/* Saldo da cliente movimentado por este atendimento */}
        {appt.status === 'concluido'
          ? apptBalance.map((e) => (
              <View key={e.id} className="mt-1 flex-row justify-between">
                <Text className="text-[14px] text-muted">
                  {e.kind === 'uso_credito' ? 'Pago com crédito' : e.kind === 'credito' ? 'Guardado como crédito' : 'Ficou devendo'}
                </Text>
                <Text className={`text-[14px] font-semibold ${e.kind === 'divida' ? 'text-[#8A6420]' : 'text-ink'}`}>
                  {formatBRL(Math.abs(e.amount))}
                </Text>
              </View>
            ))
          : null}
        {/* Pacote usado nesta sessão: toque para ver ou corrigir (nome, sessões, validade) */}
        {pkg ? (
          <Pressable
            accessibilityRole="button"
            accessibilityLabel={`Pacote ${pkg.name}, ${pkgSummary}. Abrir o pacote`}
            onPress={() => router.push({ pathname: '/pacote/editar', params: { id: pkg.id } })}
            className="mt-3 flex-row items-center rounded-xl bg-primary-soft p-3 active:opacity-70">
            <Ionicons name="ticket-outline" size={16} color={colors.primaryDark} />
            <View className="ml-2 flex-1">
              <Text numberOfLines={1} className="text-[14px] font-semibold text-primary-dark">
                {pkg.name}
              </Text>
              <Text className="text-xs text-primary-dark/80">
                {pkgSummary}
                {pkg.expiresAt ? ` · válido até ${pkg.expiresAt.split('-').reverse().join('/')}` : ''}
              </Text>
            </View>
            <Text className="mr-1 text-[13px] font-semibold text-primary-dark">Editar</Text>
            <Ionicons name="chevron-forward" size={14} color={colors.primaryDark} />
          </Pressable>
        ) : null}
        {/* Equipe: quem atende (só aparece quando o estúdio tem profissionais) */}
        {professionals.length || appt.professionalId ? (
          <View className="mt-3 flex-row items-center rounded-xl bg-bg p-3">
            <View
              className="h-3 w-3 rounded-full"
              style={{
                backgroundColor: professionals.find((p) => p.id === appt.professionalId)?.color ?? colors.primary,
              }}
            />
            <Text className="ml-2 text-[13px] text-muted">Profissional</Text>
            <Text className="ml-auto text-[14px] font-semibold text-ink">
              {professionalLabel(appt.professionalId, professionals, profile.ownerName)}
            </Text>
          </View>
        ) : null}
        {appt.locationType === 'home_service' ? (
          <Pressable accessibilityRole="button"
            onPress={() =>
              appt.serviceAddress &&
              Linking.openURL(`https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(appt.serviceAddress)}`)
            }
            className="mt-3 flex-row items-start rounded-xl bg-primary-soft p-3 active:opacity-70">
            <Ionicons name="home-outline" size={16} color={colors.primaryDark} style={{ marginTop: 1 }} />
            <View className="ml-2 flex-1">
              <Text className="text-[13px] font-semibold text-primary-dark">Atendimento a domicílio</Text>
              <Text className="text-[13px] text-primary-dark">{appt.serviceAddress || 'Endereço não informado'}</Text>
              {appt.serviceAddress ? (
                <Text className="mt-0.5 text-[12px] font-medium text-primary-dark underline">Abrir no mapa</Text>
              ) : null}
            </View>
          </Pressable>
        ) : null}
        {appt.notes ? (
          <View className="mt-3 rounded-xl bg-bg p-3">
            <Text className="text-[13px] text-muted">{appt.notes}</Text>
          </View>
        ) : null}
        {client.technicalNotes ? (
          <View className="mt-3 flex-row rounded-xl bg-primary-soft p-3">
            <Ionicons name="sparkles-outline" size={15} color={colors.primaryDark} />
            <Text className="ml-2 flex-1 text-[13px] text-primary-dark">{client.technicalNotes}</Text>
          </View>
        ) : null}
      </Card>

      {editable ? (
        <View className="mt-3">
          <Button
            title="Editar horário ou serviços"
            icon="create-outline"
            variant="secondary"
            onPress={() => router.push({ pathname: '/agendamento/novo', params: { editId: appt.id } })}
          />
        </View>
      ) : null}

      {primary && !askPayment ? (
        <View className="mt-3">
          <Button title={primary.title} icon={primary.icon} onPress={primary.onPress} loading={!!completing} />
        </View>
      ) : null}

      {askPayment && appt.status !== 'concluido' ? (
        <Card className="mt-3">
          {/* Saldo da cliente: crédito para usar, ou aviso do que ela já deve */}
          {balance > 0 && due > 0 ? (
            <Pressable
              accessibilityRole="checkbox"
              accessibilityState={{ checked: useCredit }}
              accessibilityLabel={`Usar crédito da cliente, ${formatBRL(balance)} disponível`}
              onPress={() => {
                setUseCredit((v) => !v);
                setReceived(null);
                setLeftover(null);
              }}
              className={`mb-3 flex-row items-center rounded-2xl border px-3 py-3 ${useCredit ? 'border-primary bg-primary-soft' : 'border-line bg-surface'}`}>
              <Ionicons name={useCredit ? 'checkbox' : 'square-outline'} size={20} color={useCredit ? colors.primaryDark : colors.muted} />
              <View className="ml-2 flex-1">
                <Text className="text-[14px] font-semibold text-ink">Usar crédito da cliente</Text>
                <Text className="text-xs text-muted">
                  {useCredit
                    ? `${formatBRL(creditUsed)} pagos com o crédito${balance - creditUsed > 0 ? `; sobram ${formatBRL(balance - creditUsed)}` : ''}.`
                    : `Ela tem ${formatBRL(balance)} de crédito.`}
                </Text>
              </View>
            </Pressable>
          ) : balance < 0 ? (
            <View className="mb-3 flex-row items-center rounded-2xl bg-[#FBF3E4] px-3 py-2.5">
              <Ionicons name="alert-circle-outline" size={18} color="#8A6420" />
              <Text className="ml-2 flex-1 text-[13px] text-[#8A6420]">
                Esta cliente já deve {formatBRL(-balance)} {owesFrom}.
              </Text>
            </View>
          ) : null}
          <Text className="text-[14px] font-semibold text-ink">Valor recebido</Text>
          <TextInput
            accessibilityLabel="Valor recebido"
            value={formatBRL(paidNow)}
            selectTextOnFocus
            onChangeText={(t) => setReceived(maskBRL(t).value)}
            keyboardType="number-pad"
            className="mt-2 rounded-2xl border border-line bg-surface px-4 py-3 text-[17px] font-semibold text-ink"
          />
          {diff !== 0 ? (
            <>
              <Text className="mb-2 mt-2 text-[13px] text-ink">
                {diff > 0
                  ? `Recebeu ${formatBRL(diff)} a mais. O que fazer com essa diferença?`
                  : paidNow === 0
                    ? `Nada recebido agora dos ${formatBRL(toPay)}. O que fazer com esse valor?`
                    : `Recebeu ${formatBRL(paidNow)} de ${formatBRL(toPay)}; faltam ${formatBRL(-diff)}. O que fazer com essa diferença?`}
              </Text>
              <View className="flex-row flex-wrap">
                <Chip
                  label={diff > 0 ? 'Gorjeta / acréscimo' : 'Desconto'}
                  selected={!leftoverMode}
                  onPress={() => setLeftover(null)}
                />
                <Chip
                  label={diff > 0 ? 'Guardar como crédito' : 'Fica devendo'}
                  selected={!!leftoverMode}
                  onPress={() => setLeftover(diff > 0 ? 'credito' : 'divida')}
                />
              </View>
              {leftoverMode === 'divida' ? (
                <>
                  <Text className="mb-2 mt-1 text-[13px] font-semibold text-ink">Receber quando?</Text>
                  <DueDatePicker value={debtDue} onChange={setDebtDue} allowNone />
                </>
              ) : null}
            </>
          ) : null}
          <Text className="mb-3 mt-1.5 text-xs text-muted">
            {diff === 0 ? 'Mude o valor se cobrou diferente ou recebeu a mais. ' : ''}
            {leftoverMode === 'credito'
              ? `${formatBRL(diff)} ficam de crédito para a próxima vez. `
              : leftoverMode === 'divida'
                ? `${formatBRL(-diff)} ficam pendentes na ficha da cliente${debtDue ? `, para receber em ${formatDateShort(debtDue)}` : ''}. `
                : ''}
            {paidNow > 0
              ? `${formatBRL(paidNow)} entra como receita no Financeiro ${startOfDay(start) < startOfDay(new Date()) ? `em ${formatDateShort(start)}, dia do atendimento` : 'hoje'}${pkg ? ' (o restante já foi pago no pacote)' : ''}.`
              : 'Nada entra no Financeiro.'}
          </Text>
          {paidNow === 0 ? (
            <Button title="Concluir" icon="checkmark-done-outline" onPress={() => finish()} loading={!!completing} />
          ) : (
            <Text className="mb-2 text-[14px] font-semibold text-ink">Forma de pagamento</Text>
          )}
          <View className="flex-row flex-wrap gap-2">
            {(paidNow === 0 ? [] : METHODS).map((m) => (
              <Pressable accessibilityRole="button"
                key={m}
                disabled={!!completing}
                onPress={() => finish(m)}
                className={`min-w-[46%] flex-1 flex-row items-center justify-center rounded-2xl bg-primary py-3 active:opacity-80 ${
                  completing && completing !== m ? 'opacity-40' : ''
                }`}>
                {completing === m ? (
                  <ActivityIndicator size="small" color={colors.onPrimary} style={{ marginRight: 6 }} />
                ) : null}
                <Text className="text-[14px] font-semibold text-on-primary">{paymentLabels[m]}</Text>
              </Pressable>
            ))}
          </View>
        </Card>
      ) : null}

      {/* Status (controle secundário) */}
      <SectionLabel>Mudar status</SectionLabel>
      <View className="flex-row flex-wrap gap-2">
        {STATUSES.map((s) => {
          const info = statusInfo[s];
          const active = askPayment ? s === 'concluido' : appt.status === s;
          return (
            <Pressable accessibilityRole="button" accessibilityState={{ selected: !!(active) }}
              key={s}
              onPress={() => onStatus(s)}
              style={{
                backgroundColor: active ? info.bg : colors.surface,
                borderColor: active ? info.color : colors.line,
              }}
              className="min-w-[46%] flex-1 flex-row items-center rounded-2xl border px-3 py-3">
              <View className="mr-2 h-2.5 w-2.5 rounded-full" style={{ backgroundColor: info.color }} />
              <Text className="text-[14px] font-semibold" style={{ color: active ? info.color : colors.ink }}>
                {info.label}
              </Text>
            </Pressable>
          );
        })}
      </View>

      {appt.status === 'concluido' && income ? (
        <View className="mt-3 flex-row items-center rounded-2xl bg-status-concluido-bg px-4 py-3">
          <Ionicons name="checkmark-circle" size={18} color={statusInfo.concluido.color} />
          <Text className="ml-2 flex-1 text-[13px] text-status-concluido">
            Receita lançada: {formatBRL(income.amount)}
            {income.paymentMethod ? ` · ${paymentLabels[income.paymentMethod]}` : ''}
          </Text>
        </View>
      ) : null}

      {/* Atendimento concluído: comprovante em destaque */}
      {appt.status === 'concluido' ? (
        <View className="mt-3">
          <Button
            title="Enviar comprovante"
            icon="receipt-outline"
            onPress={() => router.push({ pathname: '/agendamento/recibo', params: { id: appt.id } })}
          />
        </View>
      ) : null}

      {/* Mensagens */}
      <SectionLabel>Mensagens</SectionLabel>
      <View className="gap-2">
        {appt.status === 'concluido' ? (
          <Button title="Agradecimento no WhatsApp" icon="logo-whatsapp" variant="whatsapp" onPress={() => whatsapp('recibo')} />
        ) : appt.status !== 'cancelado' ? (
          // UX-18: cancelado não recebe lembrete nem confirmação (para reativar, "Mudar status")
          <Button title="Enviar lembrete no WhatsApp" icon="logo-whatsapp" variant="whatsapp" onPress={() => whatsapp('lembrete')} />
        ) : (
          <Text className="text-[13px] text-muted">Atendimento cancelado: lembretes e confirmação não se aplicam.</Text>
        )}
        {appt.status !== 'concluido' && appt.status !== 'cancelado' ? (
          <Button title="Enviar confirmação no WhatsApp" icon="chatbubble-outline" variant="secondary" onPress={() => whatsapp('confirmacao')} />
        ) : null}
        {/* E-mail só aparece quando o envio real estiver ligado (EMAIL_SENDING_ENABLED) */}
        {EMAIL_SENDING_ENABLED ? (
          <Button title="Enviar por e-mail" icon="mail-outline" variant="secondary" onPress={email} />
        ) : null}
      </View>

      {!acaoDone && editable && (acao === 'concluir' || acao === 'cancelar') ? (
        <RunOnce
          run={() => {
            setAcaoDone(true);
            if (acao === 'concluir') onStatus('concluido');
            else askCancel();
          }}
        />
      ) : null}

      {appt.status !== 'cancelado' ? (
        <Pressable
          accessibilityRole="button"
          accessibilityLabel="Cancelar atendimento"
          onPress={askCancel}
          className="mt-6 flex-row items-center justify-center self-center px-4 py-3 active:opacity-60">
          <Ionicons name="close-circle-outline" size={16} color="#B2474F" />
          <Text className="ml-1.5 text-[14px] font-medium text-[#B2474F]">Cancelar atendimento</Text>
        </Pressable>
      ) : null}

      <SeriesScopeSheet
        visible={askCancelScope}
        action="cancelar"
        counts={{
          one: 1,
          following: seriesTargets(appt, appointments, 'following').length + selfExtra,
          all: seriesTargets(appt, appointments, 'all').length + selfExtra,
        }}
        onChoose={cancelSeries}
        onClose={() => setAskCancelScope(false)}
      />
    </ScrollView>
  );
}
