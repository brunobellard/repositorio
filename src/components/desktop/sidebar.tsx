// Computador: menu lateral fixo com o logo e o nome do estúdio (cara de sistema próprio do estúdio).
import Ionicons from '@expo/vector-icons/Ionicons';
import { Image } from 'expo-image';
import { router, usePathname } from 'expo-router';
import type { ComponentProps } from 'react';
import { Pressable, Text, View } from 'react-native';

import { pendingOnlineRequests } from '@/components/agenda/online-requests';
import { PLANS } from '@/constants/plans';
import { useStore } from '@/data/store';
import { usePlanAccess } from '@/hooks/usePlanAccess';
import { colors } from '@/theme/colors';

type IconName = ComponentProps<typeof Ionicons>['name'];

const ITEMS: { label: string; href: string; icon: IconName; iconOn: IconName; match: (p: string) => boolean }[] = [
  {
    label: 'Hoje',
    href: '/hoje',
    icon: 'sunny-outline',
    iconOn: 'sunny',
    match: (p) => p.startsWith('/hoje'),
  },
  {
    label: 'Agenda',
    href: '/',
    icon: 'calendar-outline',
    iconOn: 'calendar',
    match: (p) => p === '/' || p.startsWith('/agendamento') || p.startsWith('/bloqueio'),
  },
  {
    label: 'Clientes',
    href: '/clientes',
    icon: 'people-outline',
    iconOn: 'people',
    match: (p) => p.startsWith('/clientes'),
  },
  {
    label: 'Financeiro',
    href: '/financeiro',
    icon: 'wallet-outline',
    iconOn: 'wallet',
    match: (p) => p.startsWith('/financeiro') || p.startsWith('/pacote'),
  },
  {
    label: 'Equipe',
    href: '/ajustes/equipe',
    icon: 'person-add-outline',
    iconOn: 'person-add',
    match: (p) => p.startsWith('/ajustes/equipe') || p.startsWith('/ajustes/profissional'),
  },
  {
    label: 'Ajustes',
    href: '/ajustes',
    icon: 'settings-outline',
    iconOn: 'settings',
    match: (p) =>
      p.startsWith('/ajustes') && !p.startsWith('/ajustes/equipe') && !p.startsWith('/ajustes/profissional'),
  },
];

export const SIDEBAR_WIDTH = 232;

export function Sidebar() {
  const pathname = usePathname();
  const { profile, appointments, professionals } = useStore();
  const { currentPlan, has } = usePlanAccess();
  // Equipe só no plano Empresarial (ou se já houver profissional cadastrada, para não sumir com ela)
  const showTeam = has('multiProfessional') || professionals.length > 0;
  const items = showTeam ? ITEMS : ITEMS.filter((it) => it.href !== '/ajustes/equipe');
  const pending = pendingOnlineRequests(appointments).length;
  const name = profile.businessName?.trim() || 'Meu estúdio';

  return (
    <View
      style={{ width: SIDEBAR_WIDTH, borderRightWidth: 1, borderRightColor: colors.line }}
      className="h-full bg-surface px-3 pb-4 pt-5">
      {/* Marca do estúdio: logo (ou a inicial na cor do tema) e o nome */}
      <Pressable
        accessibilityRole="button"
        accessibilityLabel={`${name}, dados do estúdio`}
        onPress={() => router.navigate('/ajustes/estudio')}
        className="mb-6 flex-row items-center rounded-xl px-2 py-1.5 active:opacity-70">
        {profile.logoUrl ? (
          <Image
            source={{ uri: profile.logoUrl }}
            style={{ width: 40, height: 40, borderRadius: 12 }}
            contentFit="cover"
            accessibilityIgnoresInvertColors
          />
        ) : (
          <View
            style={{ width: 40, height: 40, borderRadius: 12, backgroundColor: colors.primary }}
            className="items-center justify-center">
            <Text className="text-[17px] font-bold text-white">{name.charAt(0).toUpperCase()}</Text>
          </View>
        )}
        <Text numberOfLines={2} className="ml-3 flex-1 text-[15px] font-semibold leading-5 text-ink">
          {name}
        </Text>
      </Pressable>

      {items.map((it) => {
        const on = it.match(pathname);
        return (
          <Pressable
            key={it.href}
            accessibilityRole="link"
            accessibilityState={{ selected: on }}
            onPress={() => router.navigate(it.href as never)}
            className={`mb-0.5 flex-row items-center rounded-xl px-3 py-2.5 hover:bg-bg active:opacity-70 ${
              on ? 'bg-primary-soft' : ''
            }`}>
            <Ionicons name={on ? it.iconOn : it.icon} size={19} color={on ? colors.primaryDark : colors.muted} />
            <Text className={`ml-3 flex-1 text-[14px] ${on ? 'font-semibold text-primary-dark' : 'text-ink'}`}>
              {it.label}
            </Text>
            {it.label === 'Agenda' && pending ? (
              <View style={{ backgroundColor: colors.primaryDark }} className="min-w-[20px] items-center rounded-full px-1.5">
                <Text className="text-[11px] font-bold text-white">{pending}</Text>
              </View>
            ) : null}
          </Pressable>
        );
      })}

      <View className="flex-1" />

      <View className="border-t border-line px-2 pt-3">
        <Text numberOfLines={1} className="text-[13px] font-medium text-ink">
          {profile.ownerName || name}
        </Text>
        <Pressable accessibilityRole="link" onPress={() => router.navigate('/ajustes/assinatura')} hitSlop={6}>
          <Text className="text-[12px] text-muted">Plano {PLANS[currentPlan].name}</Text>
        </Pressable>
      </View>
    </View>
  );
}
