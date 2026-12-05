import Ionicons from '@expo/vector-icons/Ionicons';
import { router, Stack } from 'expo-router';
import { useEffect, useRef, useState } from 'react';
import { ActivityIndicator, Platform, ScrollView, Text, View } from 'react-native';

import { KeyboardView } from '@/components/keyboard-view';
import { Button, Field } from '@/components/ui';
import { friendlyError, supabase } from '@/lib/supabase';
import { colors } from '@/theme/colors';
import { AppLogo } from '@/components/app-logo';

type Phase = 'checking' | 'form' | 'done' | 'invalid';

/**
 * Lê o link do e-mail. O modelo atual manda ?token_hash=...&type=recovery (link no nosso domínio);
 * links antigos passavam pelo Supabase e chegavam com #access_token=...&refresh_token=...
 */
function readRecoveryLink() {
  if (Platform.OS !== 'web' || typeof window === 'undefined') return null;
  const query = new URLSearchParams(window.location.search);
  const hash = new URLSearchParams(window.location.hash.replace(/^#/, ''));
  return {
    tokenHash: query.get('type') === 'recovery' ? query.get('token_hash') : null,
    accessToken: hash.get('access_token'),
    refreshToken: hash.get('refresh_token'),
  };
}

/** Abre a sessão de recuperação a partir do link. Devolve true se deu certo. */
async function openRecoverySession(link: NonNullable<ReturnType<typeof readRecoveryLink>>) {
  if (link.tokenHash) {
    const { error } = await supabase.auth.verifyOtp({ token_hash: link.tokenHash, type: 'recovery' });
    return !error;
  }
  if (link.accessToken && link.refreshToken) {
    const { error } = await supabase.auth.setSession({
      access_token: link.accessToken,
      refresh_token: link.refreshToken,
    });
    return !error;
  }
  return false;
}

/**
 * Página do site aberta pelo link "redefinir senha" do e-mail.
 * Pública: não depende de login no app.
 */
export default function RedefinirSenha() {
  const [link] = useState(readRecoveryLink);
  const hasTokens = !!link && (!!link.tokenHash || (!!link.accessToken && !!link.refreshToken));
  const [phase, setPhase] = useState<Phase>(hasTokens ? 'checking' : 'invalid');
  const [password, setPassword] = useState('');
  const [confirm, setConfirm] = useState('');
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const started = useRef(false);

  useEffect(() => {
    // O link só vale uma vez: não pode ser usado de novo se o efeito rodar duas vezes
    if (!link || !hasTokens || started.current) return;
    started.current = true;
    openRecoverySession(link).then((ok) => {
      setPhase(ok ? 'form' : 'invalid');
      // Tira os tokens da barra de endereço
      if (typeof window !== 'undefined') window.history.replaceState(null, '', window.location.pathname);
    });
  }, [link, hasTokens]);

  const valid = password.length >= 6 && password === confirm && !busy;

  async function save() {
    if (!valid) return;
    setBusy(true);
    setError(null);
    const { error: e } = await supabase.auth.updateUser({ password });
    setBusy(false);
    if (e) return setError(friendlyError(e));
    // Encerra a sessão deste navegador: a pessoa entra no app com a senha nova
    await supabase.auth.signOut({ scope: 'local' });
    setPhase('done');
  }

  return (
    <KeyboardView>
    <ScrollView className="flex-1 bg-bg" contentContainerStyle={{ flexGrow: 1, justifyContent: 'center', padding: 24 }} keyboardShouldPersistTaps="handled">
      <Stack.Screen options={{ title: 'Redefinir senha' }} />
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
              O link de redefinição vale por pouco tempo e só pode ser usado uma vez. Peça um novo link no app, em Entrar → &quot;Esqueci minha senha&quot;.
            </Text>
            <View className="mt-5 w-full">
              <Button title="Ir para o login" variant="secondary" onPress={() => router.replace('/login')} />
            </View>
          </View>
        ) : phase === 'done' ? (
          <View className="items-center">
            <Ionicons name="checkmark-circle" size={40} color={colors.primary} />
            <Text className="mt-3 text-center text-lg font-semibold text-ink">Senha alterada!</Text>
            <Text className="mt-1 text-center text-[14px] leading-5 text-muted">
              Volte ao app e entre com seu e-mail e a nova senha.
            </Text>
          </View>
        ) : (
          <>
            <Text className="mb-1 text-[18px] font-semibold text-ink">Crie uma nova senha</Text>
            <Text className="mb-4 text-[13px] text-muted">Use pelo menos 6 caracteres.</Text>
            <Field
              label="Nova senha"
              value={password}
              onChangeText={setPassword}
              secureTextEntry
              autoComplete="new-password"
              placeholder="Mínimo 6 caracteres"
            />
            <Field
              label="Repita a nova senha"
              value={confirm}
              onChangeText={setConfirm}
              secureTextEntry
              autoComplete="new-password"
              onSubmitEditing={save}
            />
            {confirm && password !== confirm ? (
              <Text className="-mt-1 mb-3 text-[12px] text-[#B2474F]">As senhas não são iguais.</Text>
            ) : null}
            {error ? (
              <View className="mb-3 rounded-2xl bg-primary-soft px-4 py-3">
                <Text className="text-[13px] text-primary-dark">{error}</Text>
              </View>
            ) : null}
            <Button title={busy ? 'Salvando…' : 'Salvar nova senha'} loading={busy} disabled={!valid} onPress={save} />
          </>
        )}
      </View>
    </ScrollView>
    </KeyboardView>
  );
}
