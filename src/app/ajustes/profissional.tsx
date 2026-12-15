import Ionicons from '@expo/vector-icons/Ionicons';
import { Stack, useLocalSearchParams } from 'expo-router';
import { useState } from 'react';
import { Pressable, ScrollView, Text, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { HeaderKeyboardView } from '@/components/keyboard-view';
import { MissingItem } from '@/components/missing-item';
import { PlanGate } from '@/components/plan-gate';
import { Button, Chip, Field, SectionLabel } from '@/components/ui';
import { useStore } from '@/data/store';
import { closeModal } from '@/lib/confirm';
import { PROFESSIONAL_COLORS } from '@/lib/team';

export default function EditarProfissional() {
  const { id } = useLocalSearchParams<{ id?: string }>();
  const { professionals } = useStore();
  // Aberta por link ou F5: espera a profissional chegar (senão viraria um cadastro novo, vazio)
  if (id && !professionals.some((p) => p.id === id)) {
    return (
      <MissingItem title="Editar profissional" loadingText="Carregando profissional…" missingText="Profissional não encontrada." />
    );
  }
  // Cadastrar precisa do plano; editar quem já existe continua liberado (ex.: depois de baixar de plano)
  if (!id) {
    return (
      <PlanGate feature="multiProfessional">
        <ProfessionalForm key="nova" />
      </PlanGate>
    );
  }
  return <ProfessionalForm key={id} />;
}

function ProfessionalForm() {
  const { id } = useLocalSearchParams<{ id?: string }>();
  const { professionals, services, saveProfessional } = useStore();
  const insets = useSafeAreaInsets();
  const existing = professionals.find((p) => p.id === id);
  const used = new Set(professionals.map((p) => p.color));

  const [name, setName] = useState(existing?.name ?? '');
  const [color, setColor] = useState(
    existing?.color ?? PROFESSIONAL_COLORS.find((c) => !used.has(c)) ?? PROFESSIONAL_COLORS[0],
  );
  // Vazio = faz todos os serviços
  const [serviceIds, setServiceIds] = useState<string[]>(existing?.serviceIds ?? []);
  // Comissão em %, digitada como texto ("40" ou "37,5")
  const [commission, setCommission] = useState(existing?.commissionPercent ? String(existing.commissionPercent).replace('.', ',') : '');
  const commissionValue = commission.trim() ? Number(commission.replace(',', '.')) : 0;
  const commissionOk = Number.isFinite(commissionValue) && commissionValue >= 0 && commissionValue <= 100;
  const [saving, setSaving] = useState(false);

  const available = services.filter((s) => !s.removed && s.active);
  const allServices = serviceIds.length === 0;
  const canSave = !!name.trim() && commissionOk && !saving;

  function toggleService(sid: string) {
    setServiceIds((list) => (list.includes(sid) ? list.filter((x) => x !== sid) : [...list, sid]));
  }

  async function save() {
    if (!canSave) return;
    setSaving(true);
    const ok = await saveProfessional({
      id: existing?.id,
      name: name.trim(),
      color,
      // Marcou todos um a um: mesmo que "todos" (e inclui os serviços criados depois)
      serviceIds: available.every((s) => serviceIds.includes(s.id)) ? [] : serviceIds,
      isActive: existing?.isActive ?? true,
      // Mantém o horário próprio dela (editado em Horário de funcionamento)
      hours: existing?.hours,
      commissionPercent: Math.round(commissionValue * 100) / 100,
    });
    setSaving(false);
    if (ok) closeModal();
  }

  return (
    <HeaderKeyboardView>
      <Stack.Screen options={{ title: existing ? 'Editar profissional' : 'Nova profissional' }} />
      <ScrollView contentContainerStyle={{ padding: 20, paddingBottom: 24 }} keyboardShouldPersistTaps="handled">
        <Field
          label="Nome"
          value={name}
          onChangeText={(t) => setName(t.slice(0, 60))}
          placeholder="Ex: Ana"
          autoFocus={!existing}
        />

        <SectionLabel>Cor na agenda</SectionLabel>
        <View className="flex-row flex-wrap">
          {PROFESSIONAL_COLORS.map((c) => (
            <Pressable
              key={c}
              accessibilityRole="button"
              accessibilityLabel={`Cor ${c}`}
              accessibilityState={{ selected: color === c }}
              onPress={() => setColor(c)}
              className="mb-2 mr-2 h-10 w-10 items-center justify-center rounded-full"
              style={{ backgroundColor: c, borderWidth: color === c ? 3 : 0, borderColor: '#FFFFFF' }}>
              {color === c ? <Ionicons name="checkmark" size={18} color="#FFFFFF" /> : null}
            </Pressable>
          ))}
        </View>

        <SectionLabel>Serviços que ela faz</SectionLabel>
        <View className="flex-row flex-wrap">
          <Chip label="Todos os serviços" selected={allServices} onPress={() => setServiceIds([])} />
          {available.map((s) => (
            <Chip key={s.id} label={s.name} selected={serviceIds.includes(s.id)} onPress={() => toggleService(s.id)} />
          ))}
        </View>
        <Text className="mt-1 text-[12px] leading-4 text-muted">
          {allServices
            ? 'Ela aparece para qualquer serviço, inclusive os que você cadastrar depois.'
            : 'Ao agendar, ela só aparece quando todos os serviços escolhidos estão marcados aqui.'}
        </Text>

        <SectionLabel>Comissão</SectionLabel>
        <View className="flex-row items-center">
          <View className="w-28">
            <Field
              label="Porcentagem"
              value={commission}
              onChangeText={(t) => setCommission(t.replace(/[^\d,.]/g, '').slice(0, 5))}
              placeholder="0"
              keyboardType="decimal-pad"
            />
          </View>
          <Text className="ml-2 mt-3 text-[16px] font-semibold text-ink">%</Text>
        </View>
        <Text className={`-mt-1 text-[12px] leading-4 ${commissionOk ? 'text-muted' : 'text-[#B2474F]'}`}>
          {commissionOk
            ? 'Sobre o valor dos serviços dos atendimentos concluídos por ela (sem a taxa de deslocamento). O Financeiro mostra quanto pagar.'
            : 'Use um número de 0 a 100.'}
        </Text>
      </ScrollView>

      <View className="border-t border-line bg-surface px-5 pt-3" style={{ paddingBottom: Math.max(insets.bottom, 12) }}>
        <Button title={saving ? 'Salvando…' : 'Salvar profissional'} onPress={save} disabled={!canSave} />
      </View>
    </HeaderKeyboardView>
  );
}
