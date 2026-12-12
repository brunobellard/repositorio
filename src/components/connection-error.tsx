import Ionicons from '@expo/vector-icons/Ionicons';
import { Stack } from 'expo-router';
import { Text, View } from 'react-native';

import { Button } from '@/components/ui';
import { colors } from '@/theme/colors';

/**
 * Página pública (link de agendamento ou de confirmação) que não carregou por falta de internet.
 * Antes aparecia "Link não encontrado", e a cliente achava que o link estava errado.
 */
export function ConnectionError({ onRetry }: { onRetry: () => void }) {
  return (
    <View className="flex-1 items-center justify-center bg-bg px-8">
      <Stack.Screen options={{ title: 'Sem conexão' }} />
      <Ionicons name="cloud-offline-outline" size={36} color={colors.muted} />
      <Text accessibilityRole="header" className="mt-3 text-lg font-semibold text-ink">
        Sem conexão com a internet
      </Text>
      <Text className="mb-6 mt-1 text-center text-[14px] text-muted">
        Não foi possível abrir esta página agora. Confira a internet e tente de novo.
      </Text>
      <View className="w-full max-w-[320px]">
        <Button title="Tentar de novo" icon="refresh" onPress={onRetry} />
      </View>
    </View>
  );
}
