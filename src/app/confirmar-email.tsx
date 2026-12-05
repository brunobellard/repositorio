import Ionicons from '@expo/vector-icons/Ionicons';
import { Link, router, Stack } from 'expo-router';
import { useEffect, useRef, useState } from 'react';
import { ActivityIndicator, Platform, ScrollView, Text, View } from 'react-native';

import { AppLogo } from '@/components/app-logo';
import { Button } from '@/components/ui';
import { supabase } from '@/lib/supabase';
import { colors } from '@/theme/colors';

type Phase = 'checking' | 'done' | 'invalid';

// Tipos de link que esta página aceita (confirmar cadastro e confirmar a troca de e-mail)
const TYPES = ['signup', 'email', 'email_change'] as const;
type ConfirmType = (typeof TYPES)[number];

/** Lê ?token_hash=...&type=... do link do e-mail. */
function readConfirmLink() {
  if (Platform.OS !== 'web' || typeof window === 'undefined') return null;
  const query = new URLSearchParams(window.location.search);
  const tokenHash = query.get('token_hash');
  const type = query.get('type') as ConfirmType | null;
  if (!tokenHash || !type || !TYPES.includes(type)) return null;
  return { tokenHash, type };
}

/**
 * Página do site aberta pelos links "confirmar e-mail" e "confirmar troca de e-mail".
 * Pública: não depende de login. Confirma e devolve a pessoa ao app.
 */
export default function ConfirmarEmail() {
  const [link] = useState(readConfirmLink);
  const [phase, setPhase] = useState<Phase>(link ? 'checking' : 'invalid');
  const started = useRef(false);

  useEffect(() => {
    // O link só vale uma vez: não pode ser usado de novo se o efeito rodar duas vezes
    if (!link || started.current) return;
    started.current = true;
    supabase.auth.verifyOtp({ token_hash: link.tokenHash, type: link.type }).then(async ({ error }) => {
      if (typeof window !== 'undefined') window.history.replaceState(null, '', window.location.pathname);
      if (error) return setPhase('invalid');
      // A confirmação abre uma sessão neste navegador; a pessoa entra pelo app com o e-mail e a senha
      await supabase.auth.signOut({ scope: 'local' });
      setPhase('done');
    });
  }, [link]);

  const emailChange = link?.type === 'email_change';

  return (
    <ScrollView className="flex-1 bg-bg" contentContainerStyle={{ flexGrow: 1, justifyContent: 'center', padding: 24 }}>
      <Stack.Screen options={{ title: 'Confirmar e-mail' }} />
      <View className="w-full max-w-[420px] self-center">
        <View className="mb-6 items-center">
          <View className="mb-3">
            <AppLogo size={56} />
          </View>
          <Text className="text-[22px] font-bold tracking-tight text-ink">Bellaflow</Text>
        </View>

        {phase === 'checking' ? (
          <ActivityIndicator color={colors.primary} />
        ) : phase === 'invalid' ? (
          <View className="items-center">
            <Ionicons name="link-outline" size={32} color={colors.muted} />
            <Text className="mt-3 text-center text-lg font-semibold text-ink">Link inválido ou expirado</Text>
            <Text className="mt-1 text-center text-[14px] leading-5 text-muted">
              O link de confirmação só pode ser usado uma vez. Se você já confirmou, é só entrar no app com seu e-mail e senha.
            </Text>
            <View className="mt-5 w-full">
              <Button title="Ir para o login" variant="secondary" onPress={() => router.replace('/login')} />
            </View>
          </View>
        ) : (
          <View className="items-center">
            <Ionicons name="checkmark-circle" size={40} color={colors.primary} />
            <Text className="mt-3 text-center text-lg font-semibold text-ink">
              {emailChange ? 'Troca de e-mail confirmada!' : 'E-mail confirmado!'}
            </Text>
            <Text className="mt-1 text-center text-[14px] leading-5 text-muted">
              {emailChange
                ? 'Use o novo e-mail para entrar no app a partir de agora.'
                : 'Sua conta está ativa. Volte ao app e entre com seu e-mail e senha.'}
            </Text>
            <Link href="/login" className="mt-5 text-[15px] font-medium text-primary-dark">
              Entrar pelo site
            </Link>
          </View>
        )}
      </View>
    </ScrollView>
  );
}
