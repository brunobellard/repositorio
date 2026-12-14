import Ionicons from '@expo/vector-icons/Ionicons';
import { router } from 'expo-router';
import { Pressable, ScrollView, Text, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { ListSkeleton } from '@/components/skeleton';
import { Avatar, Button, Toggle } from '@/components/ui';
import { TeamHoursGrid } from '@/components/desktop/team-hours-grid';
import { useStore } from '@/data/store';
import { useDesktop } from '@/hooks/useDesktop';
import { usePlanAccess } from '@/hooks/usePlanAccess';
import { confirmAction } from '@/lib/confirm';
import { requireFeature } from '@/lib/upgrade';
import { colors } from '@/theme/colors';
import type { Professional } from '@/types';

export default function EquipeScreen() {
  const { professionals, services, appointments, profile, saveProfessional, updateProfile, loading } = useStore();
  const access = usePlanAccess();
  const insets = useSafeAreaInsets();
  const canTeam = access.has('multiProfessional');
  const desktop = useDesktop();

  if (loading) return <ListSkeleton rows={4} />;

  const add = () => requireFeature(canTeam, 'multiProfessional') && router.push('/ajustes/profissional');

  const upcoming = (p: Professional) =>
    appointments.filter(
      (a) => a.professionalId === p.id && a.status !== 'cancelado' && a.status !== 'concluido' && new Date(a.startsAt) > new Date(),
    ).length;

  function servicesText(p: Professional) {
    if (!p.serviceIds?.length) return 'Todos os serviços';
    const names = services.filter((s) => p.serviceIds!.includes(s.id) && !s.removed).map((s) => s.name);
    return names.length ? names.join(', ') : 'Nenhum serviço';
  }

  function toggle(p: Professional, on: boolean) {
    if (on) {
      // Reativar conta como cadastrar: só no Empresarial
      if (!requireFeature(canTeam, 'multiProfessional')) return;
      saveProfessional({ ...p, isActive: true });
      return;
    }
    const n = upcoming(p);
    confirmAction(
      `Desativar ${p.name}?`,
      n
        ? `${p.name} tem ${n} ${n === 1 ? 'atendimento marcado' : 'atendimentos marcados'}. Eles continuam na agenda dela, mas ela deixa de aparecer para novos agendamentos.`
        : 'Ela deixa de aparecer para novos agendamentos. O histórico continua guardado e dá para reativar quando quiser.',
      () => saveProfessional({ ...p, isActive: false }),
      'Desativar',
    );
  }

  return (
    <View className="flex-1 bg-bg">
      <ScrollView contentContainerStyle={{ padding: 20, paddingBottom: desktop ? 32 : 120 }}>
        <View className="mb-4 flex-row items-start gap-4">
          <Text className="flex-1 text-[13px] leading-5 text-muted">
            Cadastre quem atende no estúdio. Ao agendar, você escolhe a profissional, e a Agenda mostra os horários de
            cada uma. Duas profissionais podem atender no mesmo horário.
          </Text>
          {/* Computador: botão compacto no topo, à direita (no celular fica o rodapé fixo) */}
          {desktop ? (
            <Pressable
              accessibilityRole="button"
              accessibilityLabel="Adicionar profissional"
              onPress={add}
              className="flex-row items-center rounded-full bg-primary px-3 py-1.5 active:opacity-80">
              <Ionicons name="add" size={15} color={colors.onPrimary} />
              <Text className="ml-1 text-[13px] font-semibold text-on-primary">Adicionar profissional</Text>
            </Pressable>
          ) : null}
        </View>

        <View className="overflow-hidden rounded-card border border-line bg-surface">
          <View className="flex-row items-center px-4 py-3">
            <Avatar name={profile.ownerName || 'Você'} size={36} />
            <View className="ml-3 flex-1">
              <Text className="text-[15px] font-medium text-ink">{profile.ownerName || 'Você'}</Text>
              <Text className="text-xs text-muted">
                Titular · {profile.ownerBookable ? 'recebe agendamentos pelo link' : 'não recebe pelo link'}
              </Text>
            </View>
            <Toggle
              label="Você recebe agendamentos pelo link"
              value={profile.ownerBookable}
              onChange={(on) => updateProfile({ ownerBookable: on })}
            />
          </View>

          {professionals.map((p) => (
            <View key={p.id} className="flex-row items-center border-t border-line pr-4">
              <Pressable
                accessibilityRole="button"
                accessibilityLabel={`Editar ${p.name}`}
                onPress={() => router.push({ pathname: '/ajustes/profissional', params: { id: p.id } })}
                className="flex-1 flex-row items-center py-3 pl-4 active:opacity-60">
                <View
                  className="h-9 w-9 items-center justify-center rounded-full"
                  style={{ backgroundColor: p.color, opacity: p.isActive ? 1 : 0.4 }}>
                  <Text className="text-[13px] font-semibold text-white">{p.name.trim().slice(0, 1).toUpperCase()}</Text>
                </View>
                <View className={`ml-3 flex-1 ${p.isActive ? '' : 'opacity-40'}`}>
                  <Text className="text-[15px] font-medium text-ink">{p.name}</Text>
                  <Text numberOfLines={1} className="text-xs text-muted">
                    {p.isActive ? `${servicesText(p)} · ${p.hours?.length ? 'horário próprio' : 'horário do estúdio'}` : 'Desativada'}
                  </Text>
                </View>
                <Ionicons name="chevron-forward" size={16} color={colors.muted} style={{ marginHorizontal: 8 }} />
              </Pressable>
              <Toggle label={`${p.name} ativa`} value={p.isActive} onChange={(on) => toggle(p, on)} />
            </View>
          ))}
        </View>

        {!professionals.length ? (
          <Text className="mt-4 text-center text-[13px] text-muted">Nenhuma profissional cadastrada ainda.</Text>
        ) : (
          <Pressable
            accessibilityRole="button"
            onPress={() => router.push('/ajustes/horarios')}
            className="mt-4 flex-row items-center rounded-card border border-line bg-surface px-4 py-3 active:opacity-60">
            <Ionicons name="time-outline" size={18} color={colors.primaryDark} />
            <Text className="ml-3 flex-1 text-[14px] text-ink">Horário e folgas de cada profissional</Text>
            <Ionicons name="chevron-forward" size={16} color={colors.muted} />
          </Pressable>
        )}
        <Text className="mt-4 text-[12px] leading-4 text-muted">
          No link de agendamento, a cliente escolhe com quem quer ser atendida ou “Sem preferência”. Cada pessoa só
          aparece para os serviços que faz.
        </Text>
        {/* Computador: a semana de todo mundo numa grade */}
        {desktop && professionals.some((p) => p.isActive) ? <TeamHoursGrid /> : null}
      </ScrollView>
      {desktop ? null : (
        <View
          className="absolute bottom-0 left-0 right-0 border-t border-line bg-surface px-5 pt-3"
          style={{ paddingBottom: Math.max(insets.bottom, 12) }}>
          <Button title="Adicionar profissional" icon="add" onPress={add} />
        </View>
      )}
    </View>
  );
}
