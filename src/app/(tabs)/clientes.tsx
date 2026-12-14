import Ionicons from '@expo/vector-icons/Ionicons';
import { router, useFocusEffect, useLocalSearchParams } from 'expo-router';
import { type ReactNode, useCallback, useEffect, useMemo, useState } from 'react';
import { FlatList, Platform, Pressable, RefreshControl, Text, View } from 'react-native';

import { ExportClientsSheet } from '@/components/export-sheets';
import { ClientsSkeleton } from '@/components/skeleton';
import { Avatar, EmptyState, Fab, Screen, ScreenTitle, SearchBar } from '@/components/ui';
import { FichaCliente } from '@/components/client-file';
import { type ClientRowData, ClientsTable, SidePanelFrame } from '@/components/desktop/clients-table';
import { balancesByClient } from '@/lib/balance';
import { useStore } from '@/data/store';
import { useDesktop } from '@/hooks/useDesktop';
import { usePlanAccess } from '@/hooks/usePlanAccess';
import { typingIn } from '@/lib/typing-in';
import { requireFeature } from '@/lib/upgrade';
import { notify } from '@/lib/confirm';
import { formatDateShort, MONTHS } from '@/lib/dates';
import { formatPhone, normalize } from '@/lib/format';
import { usePullToRefresh } from '@/lib/use-pull-to-refresh';
import { birthdaysThisMonth, clientsToRecall, fillClientMessage, lastVisitByClient, templateFor } from '@/lib/recall';
import { whatsappProvider } from '@/services/messaging';
import { colors } from '@/theme/colors';
import type { Client } from '@/types';

type Filter = 'todas' | 'retorno' | 'aniversario';

function FilterChip({ label, count, active, onPress }: { label: string; count?: number; active: boolean; onPress: () => void }) {
  return (
    <Pressable accessibilityRole="button" accessibilityState={{ selected: !!(active) }}
      onPress={onPress}
      className={`mb-2 mr-2 flex-row items-center rounded-full border px-3.5 py-1.5 ${
        active ? 'border-primary bg-primary' : 'border-line bg-surface'
      }`}>
      <Text className={`text-[13px] font-semibold ${active ? 'text-on-primary' : 'text-ink'}`}>{label}</Text>
      {count !== undefined ? (
        <View className={`ml-1.5 min-w-[18px] items-center rounded-full px-1 ${active ? 'bg-white/25' : 'bg-primary-soft'}`}>
          <Text className={`text-[11px] font-bold ${active ? 'text-on-primary' : 'text-primary-dark'}`}>{count}</Text>
        </View>
      ) : null}
    </Pressable>
  );
}

/** Botão discreto de WhatsApp dentro do card */
function WhatsAppButton({ onPress, disabled }: { onPress: () => void; disabled?: boolean }) {
  return (
    <Pressable accessibilityRole="button" accessibilityLabel="Enviar mensagem no WhatsApp"
      onPress={onPress}
      disabled={disabled}
      hitSlop={6}
      className={`h-9 w-9 items-center justify-center rounded-full bg-[#E7F5EC] active:opacity-60 ${
        disabled ? 'opacity-30' : ''
      }`}>
      <Ionicons name="logo-whatsapp" size={18} color="#1C7A4B" />
    </Pressable>
  );
}

export default function ClientesScreen() {
  const { clients: allClients, appointments, clientHistory, profile, templates, loading, refresh, balanceEntries } = useStore();
  // Clientes removidas (só histórico) não aparecem na lista, na contagem nem no retorno
  const clients = useMemo(() => allClients.filter((c) => !c.removed), [allClients]);
  const access = usePlanAccess();
  const { refreshing, onRefresh } = usePullToRefresh(refresh);
  const refreshControl = (
    <RefreshControl refreshing={refreshing} onRefresh={onRefresh} tintColor={colors.primary} colors={[colors.primary]} />
  );
  // ?q= (busca da barra de cima no computador) já abre a lista filtrada
  // ?filtro=retorno|aniversario (ex.: "Ver todas" da tela Hoje) já abre na aba certa, se o plano tiver
  const { q: qParam, filtro } = useLocalSearchParams<{ q?: string; filtro?: string }>();
  const [query, setQuery] = useState(qParam ?? '');
  const [lastQ, setLastQ] = useState(qParam);
  if (lastQ !== qParam) {
    setLastQ(qParam);
    setQuery(qParam ?? '');
  }
  const filterFromParam = (f?: string): Filter =>
    (f === 'retorno' || f === 'aniversario') && access.hasRetentionCRM ? f : 'todas';
  const [filter, setFilter] = useState<Filter>(() => filterFromParam(filtro));
  const [lastFiltro, setLastFiltro] = useState(filtro);
  if (lastFiltro !== filtro) {
    setLastFiltro(filtro);
    if (filtro) setFilter(filterFromParam(filtro));
  }
  const [exporting, setExporting] = useState(false);

  const exportButton = (
    <Pressable accessibilityRole="button"
      onPress={() => requireFeature(access.hasExport, 'export') && setExporting(true)}
      accessibilityLabel="Exportar base de clientes"
      className="flex-row items-center rounded-full border border-line bg-surface px-3 py-1.5 active:opacity-70">
      <Ionicons name="download-outline" size={14} color={colors.ink} />
      <Text className="ml-1 text-[13px] font-semibold text-ink">Exportar</Text>
    </Pressable>
  );

  const now = new Date();
  // Contas que só mudam com os dados (ou com o dia): não refaz a cada letra digitada na busca
  const today = now.toDateString();
  const recall = useMemo(
    () => clientsToRecall(clients, appointments, profile.recallDays, new Date(), clientHistory),
    // eslint-disable-next-line react-hooks/exhaustive-deps -- today: recalcula quando o dia vira
    [clients, appointments, profile.recallDays, clientHistory, today],
  );
  const birthdays = useMemo(
    () => birthdaysThisMonth(clients, new Date()),
    // eslint-disable-next-line react-hooks/exhaustive-deps -- today: recalcula quando o dia vira
    [clients, today],
  );

  const q = normalize(query.trim());
  const digits = query.replace(/\D/g, '');
  const matches = (c: Client) =>
    !q || normalize(c.name).includes(q) || (!!digits && !!c.whatsapp?.includes(digits));

  // Uma passada pelos atendimentos (antes: uma varredura completa por cliente da lista)
  const lastVisits = useMemo(
    () => lastVisitByClient(appointments, new Date().toISOString()),
    // eslint-disable-next-line react-hooks/exhaustive-deps -- today: recalcula quando o dia vira
    [appointments, today],
  );
  const lastVisit = (clientId: string) => lastVisits.get(clientId);

  async function sendWhatsApp(client: Client, text: string) {
    if (!client.whatsapp) return notify('Cliente sem WhatsApp', 'Cadastre o número na ficha da cliente.');
    try {
      await whatsappProvider.send(client.whatsapp, text);
    } catch {
      notify('Não foi possível abrir o WhatsApp');
    }
  }

  // Computador: a ficha abre ao lado da lista
  const desktop = useDesktop();
  const [selectedId, setSelectedId] = useState<string | null>(null);
  const open = (id: string) =>
    desktop ? setSelectedId(id) : router.push({ pathname: '/clientes/[id]', params: { id } });
  const showFile = desktop && !!selectedId && clients.some((c) => c.id === selectedId);
  // Computador: "+ Nova cliente" no topo, ao lado de Exportar (no celular continua o botão flutuante)
  const titleActions = desktop ? (
    <View className="flex-row items-center gap-2">
      {exportButton}
      <Pressable
        accessibilityRole="button"
        accessibilityLabel="Nova cliente (atalho C)"
        onPress={() => router.push('/clientes/nova')}
        className="flex-row items-center rounded-full bg-primary px-3 py-1.5 active:opacity-80">
        <Ionicons name="add" size={15} color={colors.onPrimary} />
        <Text className="ml-1 text-[13px] font-semibold text-on-primary">Nova cliente</Text>
        <Text className="ml-2 rounded bg-white/20 px-1.5 text-[11px] font-semibold text-on-primary">C</Text>
      </Pressable>
    </View>
  ) : (
    exportButton
  );
  // Computador: tecla C abre "Nova cliente" (só com esta tela aberta e fora de um campo de texto)
  useFocusEffect(
    useCallback(() => {
      if (!desktop || typeof document === 'undefined') return;
      const onKey = (e: KeyboardEvent) => {
        if (e.ctrlKey || e.metaKey || e.altKey || typingIn(e.target)) return;
        if (e.key === 'c' || e.key === 'C') {
          e.preventDefault();
          router.push('/clientes/nova');
        }
      };
      document.addEventListener('keydown', onKey);
      return () => document.removeEventListener('keydown', onKey);
    }, [desktop]),
  );
  useEffect(() => {
    if (!showFile || typeof document === 'undefined') return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') setSelectedId(null);
    };
    document.addEventListener('keydown', onKey);
    return () => document.removeEventListener('keydown', onKey);
  }, [showFile]);
  const withFile = (list: ReactNode) =>
    desktop ? (
      <View style={{ flex: 1, flexDirection: 'row' }}>
        <View style={{ flex: 1, minWidth: 0 }}>{list}</View>
        {showFile && selectedId ? (
          <SidePanelFrame onClose={() => setSelectedId(null)}>
            <FichaCliente key={selectedId} id={selectedId} onGone={() => setSelectedId(null)} />
          </SidePanelFrame>
        ) : null}
      </View>
    ) : (
      list
    );
  // Tabela do computador: atendimentos concluídos e saldo de cada cliente
  const tableRows = useMemo((): ClientRowData[] => {
    if (!desktop) return [];
    const visits = new Map<string, number>();
    for (const a of appointments) if (a.status === 'concluido') visits.set(a.clientId, (visits.get(a.clientId) ?? 0) + 1);
    const balances = balancesByClient(balanceEntries);
    return clients.map((c) => ({
      client: c,
      lastVisit: lastVisits.get(c.id),
      visits: visits.get(c.id) ?? 0,
      balance: balances.get(c.id) ?? 0,
    }));
  }, [desktop, appointments, clients, balanceEntries, lastVisits]);
  const rowClass = (index: number, length: number, id?: string) =>
    `flex-row items-center ${desktop && id === selectedId ? 'bg-primary-soft' : 'bg-surface'} px-4 py-3 active:bg-bg ${
      index === 0 ? 'rounded-t-card' : 'border-t border-line'
    } ${index === length - 1 ? 'rounded-b-card' : ''}`;

  const chips = (
      <View className={desktop ? 'flex-row flex-wrap' : 'flex-row flex-wrap pb-1'}>
        <FilterChip label="Todas" active={filter === 'todas'} onPress={() => setFilter('todas')} />
        <FilterChip
          label="Para chamar de volta"
          count={recall.length}
          active={filter === 'retorno'}
          onPress={() => requireFeature(access.hasRetentionCRM, 'retentionCRM') && setFilter('retorno')}
        />
        <FilterChip
          label={`Aniversariantes de ${MONTHS[now.getMonth()].toLowerCase()}`}
          count={birthdays.length}
          active={filter === 'aniversario'}
          onPress={() => requireFeature(access.hasRetentionCRM, 'retentionCRM') && setFilter('aniversario')}
        />
      </View>
  );
  // Computador: a busca é a da barra de cima (Enter traz para cá); aqui ficam os filtros à esquerda
  // e, se veio uma busca, um selo com o termo e o X para limpar
  const searchBar = desktop ? (
    <View className="mx-5 mb-1 flex-row flex-wrap items-start">
      {query.trim() ? (
        <Pressable
          accessibilityRole="button"
          accessibilityLabel={`Limpar busca por ${query.trim()}`}
          onPress={() => {
            setQuery('');
            // Tira o termo do endereço também: buscar o mesmo termo de novo volta a filtrar (BUG-039)
            router.setParams({ q: undefined });
          }}
          className="mb-2 mr-2 flex-row items-center rounded-full border border-primary bg-primary-soft px-3 py-1.5">
          <Ionicons name="search" size={13} color={colors.primaryDark} />
          <Text className="ml-1.5 text-[13px] font-semibold text-primary-dark">{`"${query.trim()}"`}</Text>
          <Ionicons name="close" size={14} color={colors.primaryDark} style={{ marginLeft: 6 }} />
        </Pressable>
      ) : null}
      {/* Ocupa só o espaço que sobra na linha: com a ficha aberta (lista estreita) os filtros descem (BUG-040) */}
      <View style={{ flexGrow: 1, flexShrink: 1, flexBasis: 0, minWidth: 0 }}>{chips}</View>
    </View>
  ) : (
    <SearchBar value={query} onChangeText={setQuery} placeholder="Buscar por nome ou telefone" />
  );

  const header = (
    <View>
      {/* Em telas estreitas o 3º filtro ficava cortado: quebra em mais de uma linha */}
      {desktop ? null : chips}
      {filter === 'retorno' ? (
        <Text className="mb-3 text-[12px] leading-4 text-muted">
          Sem atendimento há mais de {profile.recallDays} dias e sem horário marcado.{' '}
          <Text className="font-semibold text-primary-dark" onPress={() => router.push('/ajustes/retorno')}>
            Ajustar prazo
          </Text>
        </Text>
      ) : null}
      {/* Importar da agenda do celular (só no app: a web não tem acesso aos contatos) */}
      {filter === 'todas' && Platform.OS !== 'web' ? (
        <Pressable
          accessibilityRole="button"
          onPress={() => router.push('/clientes/importar')}
          className="mb-3 flex-row items-center rounded-card border border-dashed border-primary/40 bg-primary-soft/40 px-4 py-3 active:opacity-70">
          <Ionicons name="people-circle-outline" size={20} color={colors.primaryDark} />
          <Text className="ml-2 flex-1 text-[14px] font-semibold text-primary-dark">Importar contatos do celular</Text>
          <Ionicons name="chevron-forward" size={16} color={colors.primaryDark} />
        </Pressable>
      ) : null}
    </View>
  );

  // Primeiro carregamento (sem cópia no aparelho): esqueleto da busca + lista
  if (loading) {
    return (
      <Screen>
        <ScreenTitle title="Clientes" subtitle="Carregando…" />
        <ClientsSkeleton />
      </Screen>
    );
  }

  if (filter === 'retorno') {
    const list = recall.filter((r) => matches(r.client));
    return withFile(
      <Screen>
        <ScreenTitle title="Clientes" subtitle={`${clients.length} cadastradas`} right={titleActions} />
        <ExportClientsSheet visible={exporting} onClose={() => setExporting(false)} />
        {searchBar}
        <FlatList
          data={list}
          keyExtractor={(r) => r.client.id}
          contentContainerStyle={{ paddingHorizontal: 20, paddingBottom: 32 }}
          refreshControl={refreshControl}
          ListHeaderComponent={header}
          ListEmptyComponent={
            <EmptyState
              icon="sparkles-outline"
              text="Tudo em dia! Nenhuma cliente sumida no momento"
              subtitle={`Quem passar de ${profile.recallDays} dias sem voltar aparece aqui.`}
            />
          }
          renderItem={({ item: r, index }) => (
            <Pressable accessibilityRole="button" onPress={() => open(r.client.id)} className={rowClass(index, list.length, r.client.id)}>
              <Avatar name={r.client.name} />
              <View className="ml-3 flex-1">
                <Text className="text-[15px] font-semibold text-ink">{r.client.name}</Text>
                <Text numberOfLines={2} className="text-xs text-muted">
                  Última visita há <Text className="font-semibold text-ink">{r.days} dias</Text> · {r.lastService}
                </Text>
              </View>
              <WhatsAppButton
                disabled={!r.client.whatsapp}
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
            </Pressable>
          )}
        />
      </Screen>
    );
  }

  if (filter === 'aniversario') {
    const list = birthdays.filter((b) => matches(b.client));
    return withFile(
      <Screen>
        <ScreenTitle title="Clientes" subtitle={`${clients.length} cadastradas`} right={titleActions} />
        <ExportClientsSheet visible={exporting} onClose={() => setExporting(false)} />
        {searchBar}
        <FlatList
          data={list}
          keyExtractor={(b) => b.client.id}
          contentContainerStyle={{ paddingHorizontal: 20, paddingBottom: 32 }}
          refreshControl={refreshControl}
          ListHeaderComponent={header}
          ListEmptyComponent={<EmptyState icon="gift-outline" text="Nenhuma aniversariante este mês" />}
          renderItem={({ item: b, index }) => (
            <Pressable accessibilityRole="button" onPress={() => open(b.client.id)} className={rowClass(index, list.length, b.client.id)}>
              <View
                className={`h-10 w-10 items-center justify-center rounded-full ${
                  b.isToday ? 'bg-primary' : 'bg-primary-soft'
                }`}>
                <Text className={`text-[15px] font-bold ${b.isToday ? 'text-on-primary' : 'text-primary-dark'}`}>
                  {b.day}
                </Text>
              </View>
              <View className={`ml-3 flex-1 ${b.isPast ? 'opacity-50' : ''}`}>
                <Text className="text-[15px] font-semibold text-ink">{b.client.name}</Text>
                <Text className="text-xs text-muted">
                  {b.isToday ? '🎂 Hoje! · ' : ''}
                  {String(b.day).padStart(2, '0')}/{String(now.getMonth() + 1).padStart(2, '0')}
                  {b.age ? ` · ${b.isPast || b.isToday ? 'fez' : 'faz'} ${b.age} anos` : ''}
                </Text>
              </View>
              <WhatsAppButton
                disabled={!b.client.whatsapp}
                onPress={() =>
                  sendWhatsApp(b.client, fillClientMessage(templateFor('aniversario', templates).body, b.client, profile))
                }
              />
            </Pressable>
          )}
        />
      </Screen>
    );
  }

  const list = clients.filter(matches).sort((a, b) => a.name.localeCompare(b.name));
  return withFile(
    <Screen>
      <ScreenTitle title="Clientes" subtitle={`${clients.length} cadastradas`} right={titleActions} />
      <ExportClientsSheet visible={exporting} onClose={() => setExporting(false)} />
      {searchBar}
      {desktop ? (
        <View className="flex-1 px-5 pb-5">
          {header}
          <ClientsTable
            rows={tableRows.filter((r) => matches(r.client))}
            selectedId={selectedId}
            onOpen={open}
            onNewAppointment={(id) => router.push({ pathname: '/agendamento/novo', params: { clientId: id } })}
            empty={
              <EmptyState
                icon="people-outline"
                text={query.trim() ? 'Nenhuma cliente encontrada' : 'Nenhuma cliente cadastrada ainda'}
                subtitle={query.trim() ? `Nada com "${query.trim()}".` : undefined}
                actionLabel="Cadastrar nova cliente"
                onAction={() => router.push({ pathname: '/clientes/nova', params: { name: /\d/.test(query) ? '' : query.trim() } })}
              />
            }
          />
        </View>
      ) : (
      <FlatList
        data={list}
        keyExtractor={(c) => c.id}
        contentContainerStyle={{ paddingHorizontal: 20, paddingBottom: 96 }}
          refreshControl={refreshControl}
        ListHeaderComponent={header}
        ListEmptyComponent={
          <EmptyState
            icon="people-outline"
            text={query.trim() ? 'Nenhuma cliente encontrada' : 'Nenhuma cliente cadastrada ainda'}
            subtitle={query.trim() ? `Nada com "${query.trim()}".` : undefined}
            actionLabel="Cadastrar nova cliente"
            onAction={() => router.push({ pathname: '/clientes/nova', params: { name: /\d/.test(query) ? '' : query.trim() } })}
          />
        }
        renderItem={({ item: c, index }) => {
          const last = lastVisit(c.id);
          return (
            <Pressable accessibilityRole="button" onPress={() => open(c.id)} className={rowClass(index, list.length, c.id)}>
              <Avatar name={c.name} />
              <View className="ml-3 flex-1">
                <Text className="text-[15px] font-semibold text-ink">{c.name}</Text>
                <Text className="text-xs text-muted">
                  {formatPhone(c.whatsapp)}
                  {last ? ` · última visita ${formatDateShort(last)}` : ''}
                </Text>
              </View>
              <Ionicons name="chevron-forward" size={16} color={colors.muted} />
            </Pressable>
          );
        }}
      />
      )}
      {/* Nova cliente: sempre à mão, como o "+" da Agenda */}
      {desktop ? null : <Fab label="Nova cliente" onPress={() => router.push('/clientes/nova')} />}
    </Screen>
  );
}
