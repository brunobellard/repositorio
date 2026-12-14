import Ionicons from '@expo/vector-icons/Ionicons';
import { useState } from 'react';
import { KeyboardAvoidingView, Modal, Platform, Pressable, Text, TextInput, useWindowDimensions, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { Button } from '@/components/ui';
import { useAuth } from '@/data/auth';
import { isValidEmail } from '@/lib/format';
import { colors } from '@/theme/colors';

/** "Esqueci minha senha": envia o e-mail com o link para criar uma nova senha. */
export function ForgotPasswordSheet({
  visible,
  initialEmail,
  onClose,
}: {
  visible: boolean;
  initialEmail: string;
  onClose: () => void;
}) {
  const { resetPassword } = useAuth();
  const insets = useSafeAreaInsets();
  // Computador (navegador a partir de 768 px): janela centralizada; no celular, painel na base da tela
  const { width } = useWindowDimensions();
  const centered = Platform.OS === 'web' && width >= 768;
  const [email, setEmail] = useState(initialEmail);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [sentTo, setSentTo] = useState<string | null>(null);

  const valid = isValidEmail(email) && !busy;

  function close() {
    if (busy) return;
    setError(null);
    setSentTo(null);
    onClose();
  }

  async function send() {
    if (!valid) return;
    setBusy(true);
    setError(null);
    const err = await resetPassword(email);
    setBusy(false);
    if (err) return setError(err);
    setSentTo(email.trim());
  }

  return (
    <Modal visible={visible} transparent animationType="fade" onRequestClose={close} onShow={() => setEmail(initialEmail)}>
      <KeyboardAvoidingView behavior={Platform.OS === 'ios' ? 'padding' : 'height'} className="flex-1">
        <Pressable
          accessible={false}
          onPress={close}
          className={centered ? 'flex-1 items-center justify-center p-4' : 'flex-1 justify-end bg-black/30'}
          style={centered ? { backgroundColor: 'rgba(0, 0, 0, 0.4)' } : undefined}>
          <Pressable accessible={false}
            onPress={() => {}}
            className={centered ? 'w-full rounded-2xl bg-surface' : 'rounded-t-3xl bg-surface px-5 pt-3'}
            style={
              centered
                ? { maxWidth: 420, padding: 24, boxShadow: '0 20px 48px rgba(42, 35, 38, 0.22)' }
                : { paddingBottom: Math.max(insets.bottom, 16) + 4 }
            }>
            {centered ? null : <View className="mb-3 h-1 w-10 self-center rounded-full bg-line" />}
            <View className="flex-row items-center">
              <Text className="flex-1 text-[17px] font-semibold text-ink">Esqueci minha senha</Text>
              {centered ? (
                <Pressable
                  onPress={close}
                  accessibilityRole="button"
                  accessibilityLabel="Fechar"
                  hitSlop={8}
                  className="-mr-1 rounded-full p-1 hover:bg-bg active:opacity-60">
                  <Ionicons name="close" size={20} color={colors.muted} />
                </Pressable>
              ) : null}
            </View>

            {sentTo ? (
              <>
                <Text className="mt-2 text-[14px] leading-5 text-muted">
                  Se existir uma conta com <Text className="font-semibold text-ink">{sentTo}</Text>, você vai receber um
                  e-mail com o link para criar uma nova senha. Confira também a caixa de spam.
                </Text>
                <View className="mt-4">
                  <Button title="Entendi" onPress={close} />
                </View>
              </>
            ) : (
              <>
                <Text className="mt-1 text-[13px] leading-5 text-muted">
                  Informe o e-mail da sua conta. Enviaremos um link para você criar uma nova senha.
                </Text>
                <Text className="mb-1.5 mt-4 text-[13px] font-medium text-muted">E-mail</Text>
                <TextInput
                  accessibilityLabel="E-mail"
                  value={email}
                  onChangeText={setEmail}
                  placeholder="voce@email.com"
                  placeholderTextColor={colors.muted}
                  keyboardType="email-address"
                  autoCapitalize="none"
                  autoComplete="email"
                  autoCorrect={false}
                  onSubmitEditing={send}
                  className="rounded-2xl border border-line bg-bg px-4 py-3 text-[15px] text-ink"
                />
                {error ? (
                  <View className="mt-3 rounded-2xl bg-primary-soft px-4 py-3">
                    <Text className="text-[13px] text-primary-dark">{error}</Text>
                  </View>
                ) : null}
                <View className="mt-4">
                  <Button
                    title={busy ? 'Enviando…' : 'Enviar link'}
                    icon="mail-outline"
                    loading={busy}
                    disabled={!valid}
                    onPress={send}
                  />
                </View>
                <Pressable onPress={close} accessibilityRole="button" className="mt-1 items-center py-3">
                  <Text className="text-[15px] font-medium text-muted">Cancelar</Text>
                </Pressable>
              </>
            )}
          </Pressable>
        </Pressable>
      </KeyboardAvoidingView>
    </Modal>
  );
}
