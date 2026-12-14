import Ionicons from '@expo/vector-icons/Ionicons';
import { Tabs } from 'expo-router/tabs';
import type { ComponentProps } from 'react';
import type { ColorValue } from 'react-native';

import { pendingOnlineRequests } from '@/components/agenda/online-requests';
import { useStore } from '@/data/store';
import { useDesktop } from '@/hooks/useDesktop';
import { colors } from '@/theme/colors';

type IconName = ComponentProps<typeof Ionicons>['name'];

function icon(name: IconName, active: IconName) {
  function TabIcon({ color, focused, size }: { color: ColorValue; focused: boolean; size: number }) {
    return <Ionicons name={focused ? active : name} color={color as string} size={size - 2} />;
  }
  return TabIcon;
}

export default function TabsLayout() {
  // Pedidos pelo link esperando resposta: número no ícone da Agenda (UX-07)
  const { appointments } = useStore();
  const pending = pendingOnlineRequests(appointments).length;
  // Computador: a navegação fica no menu lateral (sem a barra de abas de baixo)
  const desktop = useDesktop();
  return (
    <Tabs
      screenOptions={{
        headerShown: false,
        tabBarActiveTintColor: colors.primaryDark,
        tabBarInactiveTintColor: colors.muted,
        tabBarStyle: desktop
          ? { display: 'none' }
          : {
              backgroundColor: colors.surface,
              borderTopColor: colors.line,
            },
        tabBarLabelStyle: { fontSize: 11, fontWeight: '600' },
      }}>
      <Tabs.Screen
        name="index"
        options={{
          title: 'Agenda',
          tabBarIcon: icon('calendar-outline', 'calendar'),
          tabBarBadge: pending ? pending : undefined,
          tabBarBadgeStyle: { backgroundColor: colors.primaryDark, color: '#fff', fontSize: 11 },
        }}
      />
      <Tabs.Screen
        name="clientes"
        options={{ title: 'Clientes', tabBarIcon: icon('people-outline', 'people') }}
      />
      <Tabs.Screen
        name="financeiro"
        options={{ title: 'Financeiro', tabBarIcon: icon('wallet-outline', 'wallet') }}
      />
      <Tabs.Screen
        name="ajustes"
        options={{ title: 'Ajustes', tabBarIcon: icon('settings-outline', 'settings') }}
      />
      {/* Só no computador (pelo menu lateral): no celular não vira aba */}
      <Tabs.Screen name="hoje" options={{ title: 'Hoje', tabBarItemStyle: { display: 'none' } }} />
    </Tabs>
  );
}
