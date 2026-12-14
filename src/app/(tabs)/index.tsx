import Ionicons from '@expo/vector-icons/Ionicons';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { router, useLocalSearchParams } from 'expo-router';
import { useEffect, useMemo, useRef, useState } from 'react';
import { Pressable, RefreshControl, ScrollView, Text, View } from 'react-native';

import { CalendarBar, CalendarHeader, type CalendarMode } from '@/components/agenda/calendar-header';
import { DayTimeline } from '@/components/agenda/day-timeline';
import { WeekGrid } from '@/components/agenda/week-grid';
import { AgendaSkeleton } from '@/components/skeleton';
import { EmptyState, Fab, Screen, ScreenTitle } from '@/components/ui';
import { AppointmentPanel } from '@/components/desktop/appointment-panel';
import { DayList, DaySummary } from '@/components/desktop/day-side';
import { type TeamColumn, TeamDay } from '@/components/desktop/team-day';
import { useDesktop } from '@/hooks/useDesktop';
import { usePlanAccess } from '@/hooks/usePlanAccess';
import { requireFeature } from '@/lib/upgrade';
import { usePullToRefresh } from '@/lib/use-pull-to-refresh';
import { useStore } from '@/data/store';
import { confirmAction, notify } from '@/lib/confirm';
import { GettingStarted } from '@/components/agenda/getting-started';
import { OnlineRequestsBanner } from '@/components/agenda/online-requests';
import { ConfirmationsBanner } from '@/components/agenda/confirmations-banner';
import { LatePaymentsBanner } from '@/components/agenda/late-payments-banner';
import { shareBookingLink, ShareLinkButton, useBookingLink } from '@/components/share-link-button';
import { preloadAppointmentRoutes } from '@/lib/preload-routes';
import { addDays, atMinutes, formatDayTitle, formatTime, isSameDay, startOfDay, startOfWeek } from '@/lib/dates';
import { describeHours, hoursForDay, isWithinOpenHours, overlapsBreak, timeOffOn, weekRange, WEEKDAYS_LONG } from '@/lib/hours';
import { formatBRL } from '@/lib/format';
import { amountDue } from '@/lib/packages';
import { type AgendaFilter, blocksOf, hoursOf, matchesFilter, professionalLabel } from '@/lib/team';
import { colors } from '@/theme/colors';
import type { Appointment, ScheduleBlock } from '@/types';

/** A última visão escolhida (Dia, Semana ou Mês) fica salva no aparelho */
const MODE_KEY = 'agenda-beleza:calendar-mode';
/** Equipe: de quem a Agenda está mostrando os horários (também fica salvo no aparelho) */
const TEAM_KEY = 'agenda-beleza:team-filter';

function overlapsDay(b: ScheduleBlock, day: Date) {
  const s = startOfDay(day).getTime();
  const e = s + 86_400_000;
  return new Date(b.startsAt).getTime() < e && new Date(b.endsAt).getTime() > s;
}

export default function AgendaScreen() {
  const {
    appointments: allAppointments,
    blocks: allBlocks,
    clients,
    profile,
    businessHours: studioHours,
    packages,
    removeBlock,
    loading,
    refresh,
    professionals,
    updateAppointments,
  } = useStore();
  // Equipe (plano Empresarial): filtro por profissional. Sem equipe, a Agenda fica como sempre foi.
  const [teamFilterState, setTeamFilterState] = useState<AgendaFilter>('all');
  useEffect(() => {
    AsyncStorage.getItem(TEAM_KEY)
      .then((v) => {
        if (v !== null) setTeamFilterState(v);
      })
      .catch(() => {});
  }, []);
  const setTeamFilter = (f: AgendaFilter) => {
    setTeamFilterState(f);
    AsyncStorage.setItem(TEAM_KEY, f).catch(() => {});
  };
  const hasTeam = professionals.some((p) => p.isActive);
  // Filtro numa profissional que saiu da equipe (ou equipe vazia): volta para "Todas"
  const teamFilter: AgendaFilter =
    hasTeam && (teamFilterState === 'all' || teamFilterState === '' || professionals.some((p) => p.id === teamFilterState))
      ? teamFilterState
      : 'all';
  const appointments = useMemo(
    () => (teamFilter === 'all' ? allAppointments : allAppointments.filter((a) => matchesFilter(a, teamFilter))),
    [allAppointments, teamFilter],
  );
  const proById = useMemo(() => new Map(professionals.map((p) => [p.id, p])), [professionals]);
  // Filtro numa pessoa: o expediente e as folgas dela. "Todas": o expediente e as folgas do estúdio todo.
  const filterPro = teamFilter === 'all' || teamFilter === '' ? undefined : teamFilter;
  const businessHours = useMemo(
    () => (filterPro ? hoursOf(filterPro, professionals, studioHours) : studioHours),
    [filterPro, professionals, studioHours],
  );
  const blocks = useMemo(
    () =>
      !hasTeam
        ? allBlocks
        : teamFilter === 'all'
          ? allBlocks.filter((b) => !b.professionalId && !b.ownerOnly)
          : blocksOf(allBlocks, filterPro),
    [allBlocks, hasTeam, teamFilter, filterPro],
  );
  // Nos cartões, a cor e o nome de quem atende (só com "Todas": filtrado, todos são da mesma pessoa)
  const professionalOf =
    hasTeam && teamFilter === 'all'
      ? (a: { professionalId?: string }) => {
          const p = a.professionalId ? proById.get(a.professionalId) : undefined;
          return {
            name: professionalLabel(a.professionalId, professionals, profile.ownerName),
            color: p?.color ?? colors.primary,
          };
        }
      : undefined;
  // Computador: o atendimento abre num painel ao lado, sem sair da agenda
  const desktop = useDesktop();
  const [panelId, setPanelId] = useState<string | null>(null);
  const openAppointment = (a: { id: string }) =>
    desktop ? setPanelId(a.id) : router.push({ pathname: '/agendamento/[id]', params: { id: a.id } });
  // Novo agendamento com a Agenda filtrada numa profissional: já vem escolhida
  const proParam = hasTeam && teamFilter !== 'all' && teamFilter !== '' ? { pro: teamFilter } : {};
  const { refreshing, onRefresh } = usePullToRefresh(refresh);
  // ?date=YYYY-MM-DD (ex: ao tocar na notificação de agendamento online) abre a Agenda nesse dia
  const { date: dateParam } = useLocalSearchParams<{ date?: string }>();
  const dayFromParam = (p?: string) => {
    const [y, m, d] = (p ?? '').split('-').map(Number);
    return y && m && d ? new Date(y, m - 1, d) : startOfDay(new Date());
  };
  const [pick, setPick] = useState(() => ({ param: dateParam, day: dayFromParam(dateParam) }));
  // Chegou uma data nova pela URL: ajusta o dia (atualização durante a renderização, sem efeito extra)
  if (pick.param !== dateParam) setPick({ param: dateParam, day: dayFromParam(dateParam) });
  const selected = pick.param !== dateParam ? dayFromParam(dateParam) : pick.day;
  // Trocar de dia fecha o atendimento aberto no painel (a coluna volta ao resumo do novo dia)
  const setSelected = (day: Date) => {
    setPick({ param: dateParam, day });
    setPanelId(null);
  };
  const [mode, setModeState] = useState<CalendarMode>('semana');
  useEffect(() => {
    AsyncStorage.getItem(MODE_KEY)
      .then((v) => {
        if (v === 'semana' || v === 'grade' || v === 'mes') setModeState(v);
      })
      .catch(() => {});
  }, []);
  // Computador: T = hoje, ← → = dia (semana na grade, mês no calendário) anterior/seguinte
  const keysRef = useRef({ selected, mode, setSelected });
  useEffect(() => {
    keysRef.current = { selected, mode, setSelected };
  });
  useEffect(() => {
    if (!desktop || typeof document === 'undefined') return;
    const onKey = (e: KeyboardEvent) => {
      const el = e.target as HTMLElement | null;
      if (e.ctrlKey || e.metaKey || e.altKey || (el && (el.tagName === 'INPUT' || el.tagName === 'TEXTAREA'))) return;
      const { selected: day, mode: m, setSelected: go } = keysRef.current;
      if (e.key === 't' || e.key === 'T') go(startOfDay(new Date()));
      else if (e.key === 'ArrowLeft' || e.key === 'ArrowRight') {
        const dir = e.key === 'ArrowLeft' ? -1 : 1;
        e.preventDefault();
        go(m === 'mes' ? new Date(day.getFullYear(), day.getMonth() + dir, 1) : addDays(day, dir * (m === 'grade' ? 7 : 1)));
      }
    };
    document.addEventListener('keydown', onKey);
    return () => document.removeEventListener('keydown', onKey);
  }, [desktop]);
  const setMode = (m: CalendarMode) => {
    setModeState(m);
    AsyncStorage.setItem(MODE_KEY, m).catch(() => {});
  };
  // Web: baixa em segundo plano o código das telas de agendamento (UX-15)
  useEffect(() => {
    preloadAppointmentRoutes();
  }, []);

  // Contas do calendário: só refeitas quando os dados mudam (não a cada toque em outro dia)
  const clientsById = useMemo(() => new Map(clients.map((c) => [c.id, c])), [clients]);

  const counts = useMemo(() => {
    const m = new Map<string, number>();
    for (const a of appointments) {
      if (a.status === 'cancelado') continue;
      const k = new Date(a.startsAt).toDateString();
      m.set(k, (m.get(k) ?? 0) + 1);
    }
    return m;
  }, [appointments]);
  const today = new Date().toDateString();
  const blockedDays = useMemo(() => {
    const set = new Set<string>();
    for (const b of blocks) {
      if (!b.allDay) continue;
      for (let d = startOfDay(new Date(b.startsAt)); d < new Date(b.endsAt); d = new Date(d.getTime() + 86_400_000)) {
        set.add(d.toDateString());
      }
    }
    // Dias da semana fechados (ex: domingo) também aparecem riscados no calendário
    for (let i = -45; i <= 90; i++) {
      const d = addDays(startOfDay(new Date()), i);
      if (!hoursForDay(d, businessHours).isOpen) set.add(d.toDateString());
    }
    return set;
    // eslint-disable-next-line react-hooks/exhaustive-deps -- today: refaz quando o dia vira
  }, [blocks, businessHours, today]);

  // Tudo o que ocupa este dia, inclusive o que começou na véspera e passa da meia-noite (BUG-016)
  const dayStartMs = selected.getTime();
  const dayEndMs = addDays(selected, 1).getTime();
  const dayAppts = appointments.filter(
    (a) => new Date(a.startsAt).getTime() < dayEndMs && new Date(a.endsAt).getTime() > dayStartMs,
  );
  const dayBlocks = blocks.filter((b) => overlapsDay(b, selected));
  const allDayBlock = dayBlocks.find((b) => b.allDay);
  // Cancelados não aparecem na agenda (continuam no histórico da cliente)
  const active = dayAppts.filter((a) => a.status !== 'cancelado');
  // O que o pacote já pagou na venda não entra no "previsto" do dia (só extras e deslocamento)
  // O valor entra só no dia em que o atendimento começa (não conta duas vezes o que atravessa a meia-noite)
  const expected = active
    .filter((a) => isSameDay(new Date(a.startsAt), selected))
    .reduce((t, a) => t + amountDue(a, packages), 0);
  const dayHours = hoursForDay(selected, businessHours);
  const dayOff = timeOffOn(selected, blocks);
  const closedDay = !dayHours.isOpen || !!dayOff;

  // Visão Semana (grade): tudo o que cai na semana do dia escolhido
  const weekStartMs = startOfWeek(selected).getTime();
  const weekEndMs = addDays(startOfWeek(selected), 7).getTime();
  const weekActive = appointments.filter(
    (a) =>
      a.status !== 'cancelado' &&
      new Date(a.startsAt).getTime() < weekEndMs &&
      new Date(a.endsAt).getTime() > weekStartMs,
  );
  const weekStarting = weekActive.filter((a) => new Date(a.startsAt).getTime() >= weekStartMs);

  // Computador com equipe e "Todas": o dia em colunas, uma para cada pessoa
  const teamColumns: TeamColumn[] | null =
    desktop && hasTeam && teamFilter === 'all'
      ? [
          { key: '', name: professionalLabel(undefined, professionals, profile.ownerName), color: colors.primary },
          ...professionals
            .filter((p) => p.isActive || active.some((a) => a.professionalId === p.id))
            .map((p) => ({ key: p.id, name: p.name, color: p.color })),
        ].map((c) => {
          const pid = c.key || undefined;
          const personBlocks = blocksOf(allBlocks, pid).filter((b) => overlapsDay(b, selected));
          const hours = hoursForDay(selected, hoursOf(pid, professionals, studioHours));
          const off = timeOffOn(selected, personBlocks);
          return {
            ...c,
            hours,
            closed: !hours.isOpen || !!off,
            offLabel: off ? (off.reason ?? 'Folga') : !hours.isOpen ? 'Não trabalha' : undefined,
            appointments: active.filter((a) => (a.professionalId ?? '') === c.key),
            blocks: personBlocks,
          };
        })
      : null;
  const weekExpected = weekStarting.reduce((t, a) => t + amountDue(a, packages), 0);

  /** Toque num horário vazio: avisa se for fora do expediente, folga ou pausa. */
  function onPressSlot(min: number, day: Date = selected) {
    const dayHours = hoursForDay(day, businessHours);
    const dayOff = timeOffOn(day, blocks);
    const go = (outside: boolean) =>
      router.push({
        pathname: '/agendamento/novo',
        params: { date: atMinutes(day, min).toISOString(), ...(outside ? { fora: '1' } : {}), ...proParam },
      });
    const why = dayOff
      ? `Este dia está marcado como "${dayOff.reason ?? 'Folga'}".`
      : !dayHours.isOpen
        ? `${WEEKDAYS_LONG[day.getDay()]} está como dia fechado no seu expediente.`
        : !isWithinOpenHours(dayHours, min, min + 30)
          ? `Esse horário está fora do expediente (${describeHours(dayHours)}).`
          : null;
    // Na pausa (almoço): só confirma, sem abrir o modo "fora do expediente"
    if (!why && overlapsBreak(dayHours, min, min + 30)) {
      return confirmAction(
        'Horário na sua pausa',
        `Esse horário cai na sua pausa (${dayHours.breakStart}–${dayHours.breakEnd}). Quer agendar mesmo assim?`,
        () => go(false),
        'Agendar assim mesmo',
      );
    }
    if (!why) return go(false);
    confirmAction('Fora do expediente', `${why} Quer agendar mesmo assim?`, () => go(true), 'Agendar assim mesmo');
  }

  // Computador: arrastou o cartão para outro horário (mesma pessoa, mesma duração)
  function onDragAppointment(a: Appointment, deltaMinutes: number) {
    const shiftMs = deltaMinutes * 60_000;
    const s = new Date(a.startsAt).getTime() + shiftMs;
    const e = new Date(a.endsAt).getTime() + shiftMs;
    const name = clientsById.get(a.clientId)?.name ?? 'Cliente';
    if (!isSameDay(new Date(s), new Date(a.startsAt))) return notify('Fora do dia', 'Para mudar o dia, abra o atendimento e use Editar.');
    const clash = allAppointments.find(
      (x) =>
        x.id !== a.id &&
        x.status !== 'cancelado' &&
        (x.professionalId ?? '') === (a.professionalId ?? '') &&
        new Date(x.startsAt).getTime() < e &&
        new Date(x.endsAt).getTime() > s,
    );
    if (clash) {
      return notify(
        'Horário ocupado',
        `${clientsById.get(clash.clientId)?.name ?? 'Outra cliente'} já está marcada das ${formatTime(clash.startsAt)} às ${formatTime(clash.endsAt)}.`,
      );
    }
    const series = a.recurrenceGroupId ? ' Só esta sessão muda; as outras da série continuam no horário.' : '';
    confirmAction(
      'Remarcar atendimento?',
      `${name}: de ${formatTime(a.startsAt)} para ${formatTime(new Date(s))} – ${formatTime(new Date(e))}.${series}`,
      async () => {
        if (await updateAppointments(a.id, [a.id], { shiftMs }, 'one')) notify('Atendimento remarcado');
      },
      'Remarcar',
    );
  }

  // Computador, Dia e Mês: coluna da direita fixa (resumo/lista do dia ou o atendimento escolhido)
  const sideMode = desktop && mode !== 'grade';
  const bookingLink = useBookingLink();
  const access = usePlanAccess();
  const newOnDay = () =>
    router.push({ pathname: '/agendamento/novo', params: { date: selected.toISOString(), ...proParam } });
  const blockOnDay = () =>
    router.push({
      pathname: '/bloqueio/novo',
      params: {
        date: selected.toISOString(),
        // Agenda filtrada numa pessoa: o bloqueio já vem para ela
        ...(hasTeam && teamFilter !== 'all' ? { para: teamFilter || 'owner' } : {}),
      },
    });

  function onPressBlock(b: ScheduleBlock) {
    confirmAction('Remover bloqueio?', `${b.reason ?? 'Bloqueio'} será liberado na agenda.`, () =>
      removeBlock(b.id), 'Remover',
    );
  }

  return (
    <Screen>
      <ScreenTitle
        subtitle={profile.businessName}
        title="Agenda"
        right={
          <Pressable accessibilityRole="button"
            onPress={() => {
              setSelected(startOfDay(new Date()));
            }}
            className="rounded-full border border-line bg-surface px-3.5 py-1.5">
            <Text className="text-[13px] font-semibold text-ink">Hoje</Text>
          </Pressable>
        }
      />

      {/* Computador: barra fixa (mês e Dia/Semana/Mês) acima das colunas, igual nas três visões */}
      {desktop && !loading ? (
        <CalendarBar mode={mode} onModeChange={setMode} selected={selected} onSelect={(d) => setSelected(startOfDay(d))} />
      ) : null}
      <View style={{ flex: 1, flexDirection: 'row' }}>
      {loading ? (
        <AgendaSkeleton />
      ) : (
      <ScrollView
        style={{ flex: sideMode ? 65 : 1 }}
        contentContainerStyle={{ paddingBottom: desktop ? 32 : 110 }}
        showsVerticalScrollIndicator={false}
        refreshControl={<RefreshControl refreshing={refreshing} onRefresh={onRefresh} tintColor={colors.primary} colors={[colors.primary]} />}>
        <OnlineRequestsBanner />
        <ConfirmationsBanner />
        <LatePaymentsBanner />
        <GettingStarted />
        <CalendarHeader
          mode={mode}
          onModeChange={setMode}
          selected={selected}
          onSelect={(d) => setSelected(startOfDay(d))}
          counts={counts}
          blockedDays={blockedDays}
          showCounts={desktop}
          hideNav={desktop}
        />

        {hasTeam ? (
          <ScrollView
            horizontal
            showsHorizontalScrollIndicator={false}
            contentContainerStyle={{ paddingHorizontal: 16, paddingTop: 12 }}>
            {[
              { id: 'all', label: 'Todas', color: undefined as string | undefined },
              { id: '', label: professionalLabel(undefined, professionals, profile.ownerName), color: colors.primary },
              ...professionals.filter((p) => p.isActive).map((p) => ({ id: p.id, label: p.name, color: p.color })),
            ].map((o) => {
              const on = teamFilter === o.id;
              return (
                <Pressable
                  key={o.id || 'titular'}
                  accessibilityRole="button"
                  accessibilityLabel={o.id === 'all' ? 'Agenda de todas as profissionais' : `Agenda de ${o.label}`}
                  accessibilityState={{ selected: on }}
                  onPress={() => setTeamFilter(o.id)}
                  className={`mr-2 flex-row items-center rounded-full border px-3 py-1.5 ${
                    on ? 'border-primary bg-primary-soft' : 'border-line bg-surface'
                  }`}>
                  {o.color ? <View className="mr-1.5 h-2.5 w-2.5 rounded-full" style={{ backgroundColor: o.color }} /> : null}
                  <Text className={`text-[13px] font-medium ${on ? 'text-primary-dark' : 'text-ink'}`}>{o.label}</Text>
                </Pressable>
              );
            })}
          </ScrollView>
        ) : null}

        {mode === 'grade' ? (
          <>
            <View className={desktop ? 'mx-5' : 'mx-5 mt-4'}>
              <Text className="text-[13px] text-muted">
                {weekStarting.length} {weekStarting.length === 1 ? 'atendimento' : 'atendimentos'} na semana ·{' '}
                {formatBRL(weekExpected)} previsto
              </Text>
            </View>
            {/* Computador: a grade da semana num cartão, como o Dia e o Mês */}
            <View className={desktop ? 'mx-4 mt-3 overflow-hidden rounded-card border border-line bg-surface pb-3' : ''}>
            <WeekGrid
              selected={selected}
              businessHours={businessHours}
              appointments={weekActive}
              blocks={blocks}
              clientsById={clientsById}
              onPressAppointment={openAppointment}
              onPressBlock={onPressBlock}
              onPressSlot={(day, min) => onPressSlot(min, day)}
              onPressDay={(day) => {
                setSelected(startOfDay(day));
                setMode('semana');
              }}
              professionalOf={professionalOf}
              large={desktop}
            />
            </View>
          </>
        ) : desktop && mode === 'mes' ? null : (
        <>
        {/* Computador: título, Bloquear e o aviso de dia vazio ficam no resumo ao lado */}
        {desktop ? null : (
        <View className="mx-5 mb-1 mt-5 flex-row items-center justify-between">
          <View>
            <Text className="text-lg font-semibold text-ink">{formatDayTitle(selected)}</Text>
            <Text className="text-[13px] text-muted">
              {active.length} {active.length === 1 ? 'atendimento' : 'atendimentos'} · {formatBRL(expected)} previsto
            </Text>
          </View>
          <Pressable accessibilityRole="button"
            onPress={() =>
              router.push({
                pathname: '/bloqueio/novo',
                params: {
                  date: selected.toISOString(),
                  // Agenda filtrada numa pessoa: o bloqueio já vem para ela
                  ...(hasTeam && teamFilter !== 'all' ? { para: teamFilter || 'owner' } : {}),
                },
              })
            }
            className="flex-row items-center rounded-full border border-line bg-surface px-3 py-1.5">
            <Ionicons name="lock-closed-outline" size={14} color={colors.ink} />
            <Text className="ml-1 text-[13px] font-medium text-ink">Bloquear</Text>
          </Pressable>
        </View>
        )}

        {allDayBlock ? (
          <Pressable accessibilityRole="button"
            onPress={() => onPressBlock(allDayBlock)}
            className="mx-4 mt-3 flex-row items-center rounded-card border border-dashed border-[#D9D1CF] bg-[#F3EFED] px-4 py-3">
            <Ionicons name="moon-outline" size={18} color={colors.muted} />
            <View className="ml-2 flex-1">
              <Text className="text-[14px] font-semibold text-ink">{allDayBlock.reason ?? 'Dia bloqueado'}</Text>
              <Text className="text-xs text-muted">
                {/* Pode haver atendimento neste dia: o da véspera que passa da meia-noite ou um marcado fora do expediente */}
                {active.length
                  ? `${active.length} ${active.length === 1 ? 'atendimento' : 'atendimentos'} mesmo assim · toque para liberar o dia`
                  : 'Dia inteiro sem atendimentos · toque para liberar'}
              </Text>
            </View>
          </Pressable>
        ) : teamColumns ? null : !dayHours.isOpen ? (
          <Pressable accessibilityRole="button"
            onPress={() => router.push('/ajustes/horarios')}
            className="mx-4 mt-3 flex-row items-center rounded-card border border-dashed border-[#D9D1CF] bg-[#F3EFED] px-4 py-3">
            <Ionicons name="storefront-outline" size={18} color={colors.muted} />
            <View className="ml-2 flex-1">
              <Text className="text-[14px] font-semibold text-ink">
                {filterPro && proById.get(filterPro)?.hours?.length
                  ? `${proById.get(filterPro)!.name} não trabalha neste dia`
                  : 'Estúdio fechado'}
              </Text>
              <Text className="text-xs text-muted">Dia fora do expediente semanal · toque para ajustar</Text>
            </View>
          </Pressable>
        ) : active.length === 0 && !desktop ? (
          <>
            <EmptyState
              compact
              icon="calendar-clear-outline"
              text={isSameDay(selected, new Date()) ? 'Nenhum horário marcado para hoje' : 'Nenhum horário marcado neste dia'}
              subtitle="Toque num horário livre abaixo ou crie um agendamento."
              actionLabel="+ Novo agendamento"
              onAction={() => router.push({ pathname: '/agendamento/novo', params: { date: selected.toISOString(), ...proParam } })}
            />
            {/* Dia vazio: bom momento para divulgar o link (UX-09) */}
            <View className="mx-4 mt-2">
              <ShareLinkButton place="agenda" />
            </View>
          </>
        ) : null}

        {teamColumns ? (
          <TeamDay
            day={selected}
            columns={teamColumns}
            fallbackRange={weekRange(studioHours)}
            clientsById={clientsById}
            travelBufferMinutes={profile.travelBufferMinutes}
            selectedId={panelId ?? undefined}
            onDragAppointment={onDragAppointment}
            onPressAppointment={openAppointment}
            onPressBlock={onPressBlock}
            onPressSlot={(min, key) =>
              router.push({
                pathname: '/agendamento/novo',
                params: { date: atMinutes(selected, min).toISOString(), ...(key ? { pro: key } : {}) },
              })
            }
          />
        ) : (
        <DayTimeline
          day={selected}
          hours={dayHours}
          closed={closedDay}
          fallbackRange={weekRange(businessHours)}
          appointments={active}
          blocks={dayBlocks}
          clientsById={clientsById}
          onPressAppointment={openAppointment}
          onPressBlock={onPressBlock}
          onPressSlot={onPressSlot}
          travelBufferMinutes={profile.travelBufferMinutes}
          professionalOf={professionalOf}
          selectedId={panelId ?? undefined}
          onDragAppointment={desktop ? onDragAppointment : undefined}
          hatchBreaks={desktop}
        />
        )}
        </>
        )}
      </ScrollView>
      )}
      {sideMode && !loading ? (
        <View style={{ flex: 35, minWidth: 320, maxWidth: 460 }} className="pb-4 pr-4">
          {panelId ? (
            <AppointmentPanel fill id={panelId} onClose={() => setPanelId(null)} />
          ) : mode === 'mes' ? (
            <DayList
              day={selected}
              appointments={active}
              expected={expected}
              clientsById={clientsById}
              professionalOf={professionalOf}
              onOpen={openAppointment}
              onNew={newOnDay}
              onBlock={blockOnDay}
            />
          ) : (
            <DaySummary
              day={selected}
              appointments={active}
              expected={expected}
              hours={dayHours}
              blocks={dayBlocks}
              travelBufferMinutes={profile.travelBufferMinutes}
              freeNote={
                dayOff
                  ? `${dayOff.reason ?? 'Folga'}: sem horários livres.`
                  : !dayHours.isOpen
                    ? 'Dia fora do expediente.'
                    : teamColumns
                      ? 'Escolha uma profissional acima para ver os horários livres dela.'
                      : undefined
              }
              onNew={newOnDay}
              onBlock={blockOnDay}
              onShareLink={
                bookingLink
                  ? () =>
                      requireFeature(access.hasPublicLink, 'publicLink') &&
                      shareBookingLink(bookingLink, profile.businessName, 'agenda_resumo')
                  : undefined
              }
            />
          )}
        </View>
      ) : desktop && panelId ? (
        <AppointmentPanel id={panelId} onClose={() => setPanelId(null)} />
      ) : null}
      </View>

      {/* Computador: "Novo agendamento" fica na barra de cima */}
      {desktop ? null : (
        <Fab
          label="Novo agendamento"
          onPress={() =>
            router.push({ pathname: '/agendamento/novo', params: { date: selected.toISOString(), ...proParam } })
          }
        />
      )}
    </Screen>
  );
}
