// Tela de um recurso fora do plano, aberta pelo endereço direto (favorito, histórico, F5):
// mostra o aviso no lugar do formulário. Dentro do app, requireFeature() já barra antes de navegar.
import { router } from 'expo-router';
import type { ReactNode } from 'react';
import { Pressable, ScrollView, Text } from 'react-native';

import { EmptyState } from '@/components/ui';
import { FEATURES, PLANS, type PlanFeature } from '@/constants/plans';
import { usePlanAccess } from '@/hooks/usePlanAccess';
import { closeModal } from '@/lib/confirm';

export function PlanGate({ feature, children }: { feature: PlanFeature; children: ReactNode }) {
  const access = usePlanAccess();
  if (access.has(feature)) return children;

  const { title, description, minPlan } = FEATURES[feature];
  const plan = PLANS[minPlan];
  return (
    <ScrollView className="flex-1 bg-bg" contentContainerStyle={{ padding: 20, paddingBottom: 48 }}>
      <EmptyState
        icon="lock-closed-outline"
        text={title}
        subtitle={`${description}\n\n${plan.comingSoon ? 'Em breve' : 'Disponível'} no plano ${plan.name}.`}
        actionLabel="Ver planos"
        onAction={() => router.push({ pathname: '/ajustes/assinatura', params: { plan: plan.tier } })}
      />
      <Pressable accessibilityRole="button" onPress={closeModal} className="items-center py-3 active:opacity-60">
        <Text className="text-[15px] font-medium text-muted">Voltar</Text>
      </Pressable>
    </ScrollView>
  );
}
