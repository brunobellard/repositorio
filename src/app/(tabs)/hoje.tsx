// Computador: tela "Hoje", o resumo do dia (no celular não aparece: a Agenda já faz esse papel).
import Ionicons from '@expo/vector-icons/Ionicons';
import { Redirect, router } from 'expo-router';
import { type ComponentProps, type ReactNode, useEffect, useMemo, useState } from 'react';
import { Pressable, ScrollView, Text, useWindowDimensions, View } from 'react-native';

import { ConfirmationsBanner } from '@/components/agenda/confirmations-banner';
import { LatePaymentsBanner } from '@/components/agenda/late-payments-banner';
import { OnlineRequestsBanner, pendingOnlineRequests } from '@/components/agenda/online-requests';
import { Card, EmptyState, Screen, StatusPill } from '@/components/ui';
import { useStore } from '@/data/store';
import { useDesktop } from '@/hooks/useDesktop';
import { usePlanAccess } from '@/hooks/usePlanAccess';
import { requireFeature } from '@/lib/upgrade';
import { formatDayTitle, formatTime, startOfDay } from '@/lib/dates';
import { notify } from '@/lib/confirm';
import { formatBRL } from '@/lib/format';
import { clientsToRecall, fillClientMessage, templateFor, upcomingBirthdays } from '@/lib/recall';
import { whatsappProvider } from '@/services/messaging';
import { hoursForDay, timeOffOn } from '@/lib/hours';
import { blocksOf, hoursOf, professionalLabel } from '@/lib/team';
import { colors } from '@/theme/colors';
import type { Appointment, Client } from '@/types';

type IconName = ComponentProps<typeof Ionicons>['name'];

function Stat({
  label,
  value,
  hint,
  icon,
  narrow,
}: {
  label: string;
  value: string;
  hint?: string;
  icon: IconName;
  narrow: boolean;
}) {
  return (
    <Card className="flex-1 p-5">
      {/* Ícone em cima: rótulo e valor ficam com a largura toda do cartão (não cortam a 1024 px) */}
      <View className="mb-2 h-8 w-8 items-center justify-center rounded-full bg-primary-soft">
        <Ionicons name={icon} size={16} color={colors.primaryDark} />
      </View>
      <Text numberOfLines={1} className="text-xs text-muted">
        {label}
      </Text>
      <Text numberOfLines={1} className={`mt-0.5 font-bold text-ink ${narrow ? 'text-[22px]' : 'text-[24px]'}`}>
        {value}
      </Text>
      {hint ? <Text className="mt-0.5 text-[11px] text-muted">{hint}</Text> : null}
    </Card>
  );
}

/** Botão pequeno de ação rápida (ícone), com dica ao passar o mouse */
function QuickAction({
  icon,
  label,
  onPress,
  tint = colors.ink,
}: {
  icon: IconName;
  label: string;
  onPress: () => void;
  tint?: string;
}) {
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={label}
      // Dica do navegador ao passar o mouse: o react-native-web não repassa "title", então vai direto no elemento
      ref={(el) => {
        const node = el as unknown as { setAttribute?: (k: string, v: string) => void } | null;
        node?.setAttribute?.('title', label);
      }}
      onPress={onPress}
      className="ml-1 h-8 w-8 items-center justify-center rounded-full border border-line bg-surface hover:bg-primary-soft active:opacity-70">
      <Ionicons name={icon} size={15} color={tint} />
    </Pressable>
  );
}

/** Título de seção pequeno (em caixa alta) */
function Section({ children, right }: { children: string; right?: ReactNode }) {
  return (
    <View className="mb-2 mt-1 flex-row items-center justify-between">
      <Text className="text-xs font-semibold uppercase tracking-wider text-muted">{children}</Text>
      {right}
    </View>
  );
}

/** Aviso dentro do card quando o plano não tem a lista de retorno e aniversários */
function LockedWidget({ text }: { text: string }) {
  return (
    <Pressable
      accessibilityRole="button"
      onPress={() => requireFeature(false, 'retentionCRM')}
      className="flex-row items-center py-3 active:opacity-70">
      <Ionicons name="lock-closed-outline" size={15} color={colors.muted} />
      <Text className="ml-2 flex-1 text-[13px] text-muted">{text}</Text>
      <Text className="ml-2 text-[12px] font-semibold text-primary-dark">Ver planos</Text>
    </Pressable>
  );
}

function greeting(d: Date) {
  const h = d.getHours();
  return h < 12 ? 'Bom dia' : h < 18 ? 'Boa tarde' : 'Boa noite';
}

// No celular e abaixo de 1024 px a tela não existe (a Agenda faz esse papel): quem abre /hoje pelo endereço vai para a Agenda
export default function HojeScreen() {
  const desktop = useDesktop();
  if (!desktop) return <Redirect href="/" />;
  return <HojeDesktop />;
}

function HojeDesktop() {
  const { appointments, clients: allClients, clientHistory, professionals, profile, templates, transactions, blocks, businessHours } =
    useStore();
  const clients = useMemo(() => allClients.filter((c) => !c.removed), [allClients]);
  const access = usePlanAccess();
  // Até 1280 px (ex.: notebook de 1024): só a hora de início, para sobrar espaço ao nome da cliente
  const narrow = useWindowDimensions().width < 1280;
  // Relógio: "agora" muda a cada minuto (quem está livre, próximo atendimento)
  const [now, setNow] = useState(() => new Date());
  useEffect(() => {
    const t = setInterval(() => setNow(new Date()), 60_000);
    return () => clearInterval(t);
  }, []);

  const dayStart = startOfDay(now).getTime();
  const dayEnd = dayStart + 86_400_000;
  const inToday = (iso: string) => {
    const t = new Date(iso).getTime();
    return t >= dayStart && t < dayEnd;
  };
  const today = appointments
    .filter((a) => inToday(a.startsAt) && a.status !== 'cancelado')
    .sort((a, b) => a.startsAt.localeCompare(b.startsAt));
  const expected = today.reduce((s, a) => s + a.totalPrice, 0);
  const received = transactions
    .filter((t) => t.type === 'receita' && inToday(t.occurredAt))
    .reduce((s, t) => s + t.amount, 0);
  const pending = pendingOnlineRequests(appointments).length;
  const done = today.filter((a) => a.status === 'concluido').length;
  const clientOf = (a: Appointment) => clients.find((c) => c.id === a.clientId);
  const clientName = (a: Appointment) => allClients.find((c) => c.id === a.clientId)?.name ?? 'Cliente';

  // Aniversariantes (hoje e próximos 6 dias) e clientes sumidas há mais tempo que o combinado em Ajustes
  const dayKey = now.toDateString();
  const birthdays = useMemo(
    () => upcomingBirthdays(clients, new Date()),
    // eslint-disable-next-line react-hooks/exhaustive-deps -- dayKey: recalcula quando o dia vira
    [clients, dayKey],
  );
  const recall = useMemo(
    () => clientsToRecall(clients, appointments, profile.recallDays, new Date(), clientHistory),
    // eslint-disable-next-line react-hooks/exhaustive-deps -- dayKey: recalcula quando o dia vira
    [clients, appointments, profile.recallDays, clientHistory, dayKey],
  );

  async function sendWhatsApp(client: Client, text: string) {
    if (!client.whatsapp) return notify('Cliente sem WhatsApp', 'Cadastre o número na ficha da cliente.');
    try {
      await whatsappProvider.send(client.whatsapp, text);
    } catch {
      notify('Não foi possível abrir o WhatsApp');
    }
  }
  const openAppointment = (a: Appointment) => router.push({ pathname: '/agendamento/[id]', params: { id: a.id } });
  const openClient = (c: Client) => router.push({ pathname: '/clientes/[id]', params: { id: c.id } });

  // Quem está atendendo e quem está livre agora (com equipe; sem equipe, só a titular)
  const hasTeam = professionals.some((p) => p.isActive);
  const people = [
    { id: undefined as string | undefined, name: professionalLabel(undefined, professionals, profile.ownerName), color: colors.primary },
    ...(hasTeam ? professionals.filter((p) => p.isActive).map((p) => ({ id: p.id as string | undefined, name: p.name, color: p.color })) : []),
  ];
  const nowMs = now.getTime();
  const status = people.map((p) => {
    const mine = today.filter((a) => (a.professionalId ?? undefined) === p.id);
    const current = mine.find((a) => new Date(a.startsAt).getTime() <= nowMs && new Date(a.endsAt).getTime() > nowMs);
    const next = mine.find((a) => new Date(a.startsAt).getTime() > nowMs);
    const hours = hoursForDay(now, hoursOf(p.id, professionals, businessHours));
    const off = timeOffOn(now, blocksOf(blocks, p.id));
    const text = current
      ? `Atendendo ${clientName(current)} até ${formatTime(current.endsAt)}`
      : off
        ? (off.reason ?? 'Folga hoje')
        : !hours.isOpen
          ? 'Não trabalha hoje'
          : next
            ? `Livre agora · próximo às ${formatTime(next.startsAt)}`
            : 'Livre agora · sem mais atendimentos hoje';
    return { ...p, text, busy: !!current, away: !current && (!!off || !hours.isOpen) };
  });

  return (
    <Screen>
      <ScrollView contentContainerStyle={{ padding: 24, paddingBottom: 40 }}>
        <Text className="text-[13px] text-muted">{formatDayTitle(now)}</Text>
        <Text className="mb-4 text-[26px] font-bold text-ink">
          {greeting(now)}
          {profile.ownerName ? `, ${profile.ownerName.split(' ')[0]}` : ''}
        </Text>

        <View className="mb-2 flex-row gap-4">
          <Stat narrow={narrow}
            icon="calendar-outline"
            label="Atendimentos hoje"
            value={String(today.length)}
            hint={done ? `${done} ${done === 1 ? 'concluído' : 'concluídos'}` : undefined}
          />
          <Stat narrow={narrow} icon="trending-up-outline" label="Previsto hoje" value={formatBRL(expected)} />
          <Stat narrow={narrow} icon="wallet-outline" label="Recebido hoje" value={formatBRL(received)} />
          <Stat narrow={narrow}
            icon="link-outline"
            label="Pedidos pelo link"
            value={String(pending)}
            hint={pending ? 'aguardando sua resposta' : undefined}
          />
        </View>

        <View className="-mx-4">
          <OnlineRequestsBanner />
          <ConfirmationsBanner />
          <LatePaymentsBanner />
        </View>

        {/* As duas colunas com a mesma altura: o cartão da esquerda estica até o fim da coluna da direita */}
        <View className="mt-4 flex-row gap-6" style={{ alignItems: 'stretch' }}>
          {/* Coluna principal (2/3): atendimentos de hoje com ações rápidas */}
          <View style={{ flex: 2, minWidth: 0 }}>
            <Section>Atendimentos de hoje</Section>
            {today.length ? (
              <Card className="flex-1 py-1">
                {today.map((a, i) => {
                  const past = new Date(a.endsAt).getTime() <= nowMs;
                  const started = new Date(a.startsAt).getTime() <= nowMs;
                  const open = a.status === 'pendente' || a.status === 'confirmado';
                  const pro = professionals.find((p) => p.id === a.professionalId);
                  const c = clientOf(a);
                  return (
                    <Pressable
                      key={a.id}
                      accessibilityRole="button"
                      accessibilityLabel={`${formatTime(a.startsAt)}, ${clientName(a)}`}
                      onPress={() => openAppointment(a)}
                      className={`flex-row items-center py-3 hover:bg-bg ${i ? 'border-t border-line' : ''}`}>
                      <View className={`flex-1 flex-row items-center ${past && !open ? 'opacity-60' : ''}`}>
                        <Text style={{ width: narrow ? 52 : 96 }} className="text-[14px] font-semibold text-ink">
                          {narrow ? formatTime(a.startsAt) : `${formatTime(a.startsAt)} – ${formatTime(a.endsAt)}`}
                        </Text>
                        <View className="flex-1 pr-3">
                          <Text numberOfLines={1} className="text-[14px] font-medium text-ink">
                            {clientName(a)}
                          </Text>
                          <Text numberOfLines={1} className="text-[12px] text-muted">
                            {a.services.map((s) => s.name).join(' + ')}
                            {hasTeam ? ` · com ${pro ? pro.name : professionalLabel(undefined, professionals, profile.ownerName)}` : ''}
                          </Text>
                        </View>
                        <Text className="mr-3 text-[13px] text-ink">{formatBRL(a.totalPrice)}</Text>
                        <StatusPill status={a.status} />
                      </View>
                      {/* Ações rápidas: sempre visíveis no computador */}
                      <View className="ml-3 flex-row items-center">
                        {c?.whatsapp ? (
                          <QuickAction
                            icon="logo-whatsapp"
                            label="WhatsApp"
                            tint={colors.whatsapp}
                            onPress={() => sendWhatsApp(c, `Olá, ${c.name.split(' ')[0]}!`)}
                          />
                        ) : null}
                        {open && started ? (
                          <QuickAction
                            icon="checkmark-done-outline"
                            label="Concluir e receber"
                            tint={colors.primaryDark}
                            onPress={() => openAppointment(a)}
                          />
                        ) : null}
                        <QuickAction icon="chevron-forward" label="Detalhes" onPress={() => openAppointment(a)} />
                      </View>
                    </Pressable>
                  );
                })}
              </Card>
            ) : (
              <Card className="flex-1 justify-center">
                <EmptyState
                  icon="sunny-outline"
                  text="Nenhum atendimento hoje"
                  actionLabel="+ Novo agendamento"
                  onAction={() => router.push('/agendamento/novo')}
                />
              </Card>
            )}
          </View>

          {/* Coluna lateral (1/3): agora, aniversariantes e clientes para chamar de volta */}
          <View style={{ flex: 1, minWidth: 0, gap: 16 }}>
            <View>
            <Section>{hasTeam ? 'Equipe agora' : 'Agora'}</Section>
            <Card className="py-1">
              {status.map((p, i) => (
                <View key={p.id ?? 'titular'} className={`flex-row items-center py-3 ${i ? 'border-t border-line' : ''}`}>
                  <View className="mr-3 h-2.5 w-2.5 rounded-full" style={{ backgroundColor: p.color }} />
                  <View className="flex-1">
                    <Text className="text-[14px] font-semibold text-ink">{p.name}</Text>
                    <Text className={`text-[12px] ${p.busy ? 'text-primary-dark' : 'text-muted'}`}>{p.text}</Text>
                  </View>
                  <Ionicons
                    name={p.busy ? 'cut-outline' : p.away ? 'moon-outline' : 'checkmark-circle-outline'}
                    size={18}
                    color={p.busy ? colors.primaryDark : colors.muted}
                  />
                </View>
              ))}
            </Card>
            <Pressable
              accessibilityRole="link"
              onPress={() => router.navigate('/')}
              className="mt-3 flex-row items-center justify-center rounded-xl border border-line bg-surface py-2.5 hover:bg-bg active:opacity-70">
              <Ionicons name="calendar-outline" size={16} color={colors.ink} />
              <Text className="ml-2 text-[14px] font-semibold text-ink">Abrir a agenda do dia</Text>
            </Pressable>
            </View>

            <View>
              <Section>Aniversariantes da semana</Section>
              <Card className="py-1">
                {!access.hasRetentionCRM ? (
                  <LockedWidget text="Veja quem faz aniversário e mande os parabéns pelo WhatsApp." />
                ) : birthdays.length ? (
                  birthdays.slice(0, 5).map((b, i) => (
                    <View key={b.client.id} className={`flex-row items-center py-2.5 ${i ? 'border-t border-line' : ''}`}>
                      <Ionicons
                        name={b.inDays === 0 ? 'gift' : 'gift-outline'}
                        size={16}
                        color={b.inDays === 0 ? colors.primaryDark : colors.muted}
                      />
                      <Pressable accessibilityRole="link" onPress={() => openClient(b.client)} className="ml-3 flex-1">
                        <Text numberOfLines={1} className="text-[14px] font-medium text-ink">
                          {b.client.name}
                        </Text>
                        <Text className={`text-[12px] ${b.inDays === 0 ? 'font-semibold text-primary-dark' : 'text-muted'}`}>
                          {b.inDays === 0
                            ? 'Hoje'
                            : b.inDays === 1
                              ? 'Amanhã'
                              : `${String(b.date.getDate()).padStart(2, '0')}/${String(b.date.getMonth() + 1).padStart(2, '0')}`}
                          {b.age ? ` · ${b.age} anos` : ''}
                        </Text>
                      </Pressable>
                      {b.client.whatsapp ? (
                        <QuickAction
                          icon="logo-whatsapp"
                          label="Mandar parabéns"
                          tint={colors.whatsapp}
                          onPress={() =>
                            sendWhatsApp(b.client, fillClientMessage(templateFor('aniversario', templates).body, b.client, profile))
                          }
                        />
                      ) : null}
                    </View>
                  ))
                ) : (
                  <Text className="py-3 text-[13px] text-muted">Nenhum aniversário nos próximos 7 dias.</Text>
                )}
              </Card>
            </View>

            <View>
              <Section
                right={
                  recall.length && access.hasRetentionCRM ? (
                    <Pressable accessibilityRole="link" onPress={() => router.navigate({ pathname: '/clientes', params: { filtro: 'retorno' } })}
                      hitSlop={6}>
                      <Text className="text-[12px] font-semibold text-primary-dark">Ver todas ({recall.length})</Text>
                    </Pressable>
                  ) : undefined
                }>
                Clientes para chamar de volta
              </Section>
              <Card className="py-1">
                {!access.hasRetentionCRM ? (
                  <LockedWidget text="Veja as clientes que sumiram e chame de volta com um toque." />
                ) : recall.length ? (
                  recall.slice(0, 5).map((r, i) => (
                    <View key={r.client.id} className={`flex-row items-center py-2.5 ${i ? 'border-t border-line' : ''}`}>
                      <Pressable accessibilityRole="link" onPress={() => openClient(r.client)} className="flex-1">
                        <Text numberOfLines={1} className="text-[14px] font-medium text-ink">
                          {r.client.name}
                        </Text>
                        <Text numberOfLines={1} className="text-[12px] text-muted">
                          Há {r.days} dias{r.lastService ? ` · ${r.lastService}` : ''}
                        </Text>
                      </Pressable>
                      {r.client.whatsapp ? (
                        <QuickAction
                          icon="logo-whatsapp"
                          label="Chamar no WhatsApp"
                          tint={colors.whatsapp}
                          onPress={() =>
                            sendWhatsApp(
                              r.client,
                              fillClientMessage(templateFor('reativacao', templates).body, r.client, profile, {
                                dias: r.days,
                                ultimo_servico: r.lastService,
                              }),
                            )
                          }
                        />
                      ) : null}
                    </View>
                  ))
                ) : (
                  <Text className="py-3 text-[13px] text-muted">
                    Nenhuma cliente sumida há mais de {profile.recallDays} dias.
                  </Text>
                )}
              </Card>
            </View>
          </View>
        </View>
      </ScrollView>
    </Screen>
  );
}
