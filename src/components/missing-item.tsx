// Tela de edição aberta por link ou F5 cujo item ainda não está nos dados do app.
// Enquanto a busca no servidor não termina: "Carregando…". Depois: "não encontrado" com Voltar.
// As telas só montam o formulário com o item já carregado, para os campos virem preenchidos.
import { Stack } from 'expo-router';
import { ActivityIndicator, Text, View } from 'react-native';

import { Button } from '@/components/ui';
import { useStore } from '@/data/store';
import { closeModal } from '@/lib/confirm';
import { colors } from '@/theme/colors';

export function MissingItem({
  loadingText,
  missingText,
  title,
}: {
  loadingText: string;
  missingText: string;
  /** Título do cabeçalho enquanto isso (ex: "Editar cliente", em vez de "Nova cliente") */
  title?: string;
}) {
  const { loading, firstSync } = useStore();
  return (
    <View className="flex-1 items-center justify-center bg-bg">
      {title ? <Stack.Screen options={{ title }} /> : null}
      {loading || firstSync ? (
        <>
          <ActivityIndicator color={colors.primary} />
          <Text className="mt-3 text-muted">{loadingText}</Text>
        </>
      ) : (
        <>
          <Text className="text-muted">{missingText}</Text>
          <View className="mt-4">
            <Button title="Voltar" variant="secondary" onPress={closeModal} />
          </View>
        </>
      )}
    </View>
  );
}
