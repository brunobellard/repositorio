import type { ErrorBoundaryProps } from 'expo-router';
import * as SplashScreen from 'expo-splash-screen';
import { useEffect, useRef, useState } from 'react';
import { Pressable, Text, View } from 'react-native';

import { colors } from '@/theme/colors';

/**
 * Tela mostrada quando uma tela do app quebra (erro de programação durante o desenho).
 * Sem ela, a pessoa via uma tela branca ou o app fechava. O erro vai para o Sentry
 * (ver wrapRouteErrorBoundary em services/telemetry.ts).
 *
 * Feita só com componentes básicos e estilos fixos: pode aparecer antes de o tema,
 * a conta ou os dados carregarem, e não pode depender de nada que talvez tenha quebrado.
 */
export function AppErrorFallback({ retry }: ErrorBoundaryProps) {
  const [retrying, setRetrying] = useState(false);
  // Ref além do estado: dois toques no mesmo instante (antes de a tela redesenhar) contam como um só
  const inFlight = useRef(false);

  // Erro logo na abertura: a tela de abertura sairia por cima desta
  useEffect(() => {
    SplashScreen.hideAsync().catch(() => {});
  }, []);

  const onRetry = async () => {
    if (inFlight.current) return;
    inFlight.current = true;
    setRetrying(true);
    try {
      await retry();
    } finally {
      inFlight.current = false;
      setRetrying(false);
    }
  };

  return (
    <View
      accessibilityRole="alert"
      style={{ flex: 1, alignItems: 'center', justifyContent: 'center', backgroundColor: colors.bg, padding: 32 }}>
      <Text style={{ fontSize: 18, fontWeight: '600', color: colors.ink, marginBottom: 8, textAlign: 'center' }}>
        Algo deu errado nesta tela
      </Text>
      <Text style={{ fontSize: 14, lineHeight: 20, color: colors.muted, marginBottom: 24, textAlign: 'center' }}>
        Seus dados estão salvos. Já recebemos o aviso do problema. Toque abaixo para tentar de novo.
      </Text>
      <Pressable
        accessibilityRole="button"
        accessibilityLabel="Tentar de novo"
        accessibilityState={{ busy: retrying }}
        onPress={onRetry}
        style={({ pressed }) => ({
          backgroundColor: colors.primary,
          borderRadius: 14,
          paddingVertical: 14,
          paddingHorizontal: 28,
          opacity: pressed || retrying ? 0.7 : 1,
        })}>
        <Text style={{ color: colors.onPrimary, fontSize: 15, fontWeight: '600' }}>Tentar de novo</Text>
      </Pressable>
    </View>
  );
}
