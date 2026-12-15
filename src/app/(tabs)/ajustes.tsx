import Ionicons from '@expo/vector-icons/Ionicons';
import { Image } from 'expo-image';
import { router, type Href } from 'expo-router';
import { Pressable, ScrollView, Text, View } from 'react-native';

import { openLegal } from '@/components/legal-page';
import { shareBookingLink, useBookingLink } from '@/components/share-link-button';
import { useTheme } from '@/context/ThemeContext';
import { Avatar, Card, Screen, ScreenTitle, SectionLabel, Toggle } from '@/components/ui';
import { useStore } from '@/data/store';
import { useDesktop } from '@/hooks/useDesktop';
import { useState } from 'react';

import { useAuth } from '@/data/auth';
import { useBiometricLock } from '@/data/biometric-lock';
import { usePlanAccess } from '@/hooks/usePlanAccess';
import { requireFeature } from '@/lib/upgrade';
import { appVersionLabel } from '@/lib/app-version';
import { confirmAction, notify } from '@/lib/confirm';
import { formatPhone } from '@/lib/format';
import { pushUnsupportedHere, registerForPushAsync, sendTestNotificationAsync } from '@/services/notifications';
import { colors } from '@/theme/colors';
import { THEME_PRESETS } from '@/theme/palette';
import type { IconName } from '@/components/ui';

function Row({
  icon,
  label,
  detail,
  href,
  onPress,
  soon,
}: {
  icon: IconName;
  label: string;
  detail?: string;
  href?: Href;
  onPress?: () => void;
  /** Recurso que ainda não existe: linha sem toque, com selo "Em breve" (UX-14) */
  soon?: boolean;
}) {
  if (soon) {
    return (
      <View accessible accessibilityLabel={`${label}, em breve`} className="flex-row items-center py-3">
        <View className="h-8 w-8 items-center justify-center rounded-full bg-bg">
          <Ionicons name={icon} size={16} color={colors.muted} />
        </View>
        <Text className="ml-3 flex-1 text-[15px] text-muted">{label}</Text>
        <View className="rounded-full bg-primary-soft px-2 py-0.5">
          <Text className="text-[11px] font-semibold text-primary-dark">Em breve</Text>
        </View>
      </View>
    );
  }
  return (
    <Pressable accessibilityRole="button"
      onPress={() =>
        onPress
          ? onPress()
          : href
            ? router.push(href)
            : notify('Em breve', 'Esta tela será criada na próxima etapa.')
      }
      className="flex-row items-center py-3 active:opacity-60">
      <View className="h-8 w-8 items-center justify-center rounded-full bg-primary-soft">
        <Ionicons name={icon} size={16} color={colors.primaryDark} />
      </View>
      <Text className="ml-3 flex-1 text-[15px] text-ink">{label}</Text>
      {detail ? <Text className="mr-2 text-[13px] text-muted">{detail}</Text> : null}
      <Ionicons name="chevron-forward" size={16} color={colors.muted} />
    </Pressable>
  );
}

const EXAMPLE_EXTRAS =
  ' Se as taxas da maquininha estiverem zeradas, entram taxas típicas (dá para mudar depois).' +
  ' Os dados do estúdio (razão social, CNPJ, endereço) não são alterados.' +
  ' Para tirar tudo depois, use Ajustes > Remover dados de exemplo.';

export default function AjustesScreen() {
  const desktop = useDesktop();
  const bookingLink = useBookingLink();
  // Cor escolhida (sem o ajuste de contraste), para achar o nome da paleta (BUG-018)
  const { chosenColor } = useTheme();
  const { profile, services, clients, businessHours, loadExampleData, removeExampleData, updateProfile, serviceAreas, pendingSync, professionals } = useStore();
  const activeTeam = professionals.filter((p) => p.isActive).length;
  const openDays = businessHours.filter((h) => h.isOpen).length;
  const { session, signOut } = useAuth();
  const biometric = useBiometricLock();
  const access = usePlanAccess();
  const [loadingExample, setLoadingExample] = useState(false);
  const [removingExample, setRemovingExample] = useState(false);
  const [pushStatus, setPushStatus] = useState<string | null>(null);
  const [testing, setTesting] = useState(false);

  /** Liga: registra o aparelho e salva o token. Desliga: apaga o token (para de receber). */
  async function togglePush(on: boolean) {
    if (!on) {
      setPushStatus(null);
      await updateProfile({ pushNotificationsEnabled: false, expoPushToken: undefined });
      return;
    }
    const r = await registerForPushAsync();
    await updateProfile({ pushNotificationsEnabled: true, ...(r.ok ? { expoPushToken: r.token } : {}) });
    setPushStatus(r.ok ? null : r.message);
  }

  async function testPush() {
    setTesting(true);
    try {
      // Garante um token atualizado antes do teste
      const r = await registerForPushAsync();
      if (r.ok && r.token !== profile.expoPushToken) await updateProfile({ expoPushToken: r.token });
      if (!r.ok) {
        notify(
          r.reason === 'expo-go-android' ? 'Notificações indisponíveis no Expo Go' : 'Não foi possível testar',
          r.message,
          'info',
        );
        return;
      }
      await sendTestNotificationAsync(r.token);
      notify('Notificação enviada', 'Enviada pelo serviço de push da Expo. Ela deve aparecer em alguns segundos.');
    } catch (e) {
      notify('Falha no envio', e instanceof Error ? e.message : undefined);
    } finally {
      setTesting(false);
    }
  }

  // Clientes criadas por "Carregar dados de exemplo" (UX-10)
  const exampleCount = clients.filter((c) => c.isExample && !c.removed).length;
  function askRemoveExamples() {
    confirmAction(
      'Remover dados de exemplo?',
      'Saem as clientes de exemplo e TODOS os atendimentos, pacotes e receitas delas (inclusive os que você lançou para elas), além das despesas e folgas de exemplo. Suas outras clientes e lançamentos não são alterados.',
      async () => {
        setRemovingExample(true);
        await removeExampleData();
        setRemovingExample(false);
      },
      'Remover',
    );
  }

  function askExampleData() {
    confirmAction(
      'Carregar dados de exemplo?',
      access.limits.clients === null
        ? `Serão criadas 12 clientes, agendamentos desta semana, algumas despesas e folgas, para você testar o app.${EXAMPLE_EXTRAS}`
        : `No plano ${access.plan.name}, serão criadas até 5 clientes, alguns agendamentos, despesas e folgas, para você testar o app sem gastar os limites do plano.${EXAMPLE_EXTRAS}`,
      async () => {
        setLoadingExample(true);
        const ok = await loadExampleData();
        setLoadingExample(false);
        if (ok) notify('Pronto!', 'Os dados de exemplo foram adicionados.');
      },
      'Carregar',
    );
  }
  return (
    <Screen>
      {/* Computador: o título rola junto com a página (sem faixa fixa cortando o conteúdo) */}
      {desktop ? null : <ScreenTitle title="Ajustes" />}
      <ScrollView
        contentContainerStyle={
          desktop
            ? { paddingHorizontal: 24, paddingTop: 8, paddingBottom: 40, width: '100%', maxWidth: 1152, alignSelf: 'center' }
            : { paddingHorizontal: 20, paddingBottom: 40 }
        }>
        {desktop ? (
          <View className="-mx-5">
            <ScreenTitle title="Ajustes" />
          </View>
        ) : null}
        <Card className="flex-row items-center">
          {profile.logoUrl ? (
            <Image source={{ uri: profile.logoUrl }} style={{ width: 52, height: 52, borderRadius: 16 }} contentFit="cover" />
          ) : (
            <Avatar name={profile.businessName} size={52} />
          )}
          <View className="ml-3 flex-1">
            <Text className="text-[16px] font-semibold text-ink">{profile.businessName}</Text>
            <Text className="text-[13px] text-muted">{[profile.ownerName, formatPhone(profile.phone), profile.instagram ? `@${profile.instagram}` : ''].filter(Boolean).join(' · ')}</Text>
          </View>
        </Card>

        {/* Plano atual */}
        <Pressable accessibilityRole="button"
          onPress={() => router.push('/ajustes/assinatura')}
          className="mt-3 flex-row items-center rounded-card border border-primary/40 bg-primary-soft px-4 py-3 active:opacity-80">
          <Ionicons name="sparkles" size={18} color={colors.primaryDark} />
          <View className="ml-3 flex-1">
            <Text className="text-[14px] font-semibold text-primary-dark">
              {access.isTrialActive
                ? `Período de teste ${access.plan.name}`
                : access.trialExpired
                  ? 'Teste encerrado · Plano Free'
                  : `Plano ${access.plan.name}`}
            </Text>
            <Text className="text-[12px] text-primary-dark">
              {access.isTrialActive
                ? `${access.daysLeftInTrial} ${access.daysLeftInTrial === 1 ? 'dia restante' : 'dias restantes'}`
                : access.currentPlan === 'free'
                  ? 'Até 10 clientes e 20 agendamentos por mês'
                  : 'Assinatura ativa'}
            </Text>
          </View>
          <View className="rounded-full bg-primary px-3 py-1.5">
            <Text className="text-[12px] font-semibold text-on-primary">Ver planos</Text>
          </View>
        </Pressable>

        {/* Computador: as seções em duas colunas */}
        <View style={desktop ? { flexDirection: 'row', gap: 24, alignItems: 'flex-start' } : undefined}>
        <View style={desktop ? { flex: 1 } : undefined}>
        <SectionLabel>Estúdio</SectionLabel>
        <Card className="py-1">
          <Row icon="storefront-outline" label="Dados do estúdio" href="/ajustes/estudio" />
          {/* Link de agendamento em linha própria (UX-09): compartilhar sem procurar em Dados do estúdio */}
          {bookingLink ? (
            <Row
              icon="share-social-outline"
              label="Compartilhar link de agendamento"
              detail={access.hasPublicLink ? undefined : 'Intermediário'}
              onPress={() => requireFeature(access.hasPublicLink, 'publicLink') && shareBookingLink(bookingLink, profile.businessName, 'ajustes')}
            />
          ) : null}
          <Row
            icon="color-palette-outline"
            label="Aparência e cores"
            detail={THEME_PRESETS.find((p) => p.hex === chosenColor)?.name ?? chosenColor}
            href="/ajustes/aparencia"
          />
          <Row
            icon="sparkles-outline"
            label="Serviços e preços"
            detail={`${services.filter((s) => s.active).length} ativos`}
            href="/ajustes/servicos"
          />
          {/* No computador, quem tem equipe já acessa pelo menu lateral; sem o plano, a linha continua (leva ao Empresarial) */}
          {desktop && (access.has('multiProfessional') || professionals.length > 0) ? null : (
            <Row
              icon="people-outline"
              label="Equipe"
              detail={
                activeTeam
                  ? `${activeTeam + 1} profissionais`
                  : access.has('multiProfessional')
                    ? 'Cadastrar'
                    : 'Empresarial'
              }
              onPress={() =>
                (professionals.length > 0 || requireFeature(access.has('multiProfessional'), 'multiProfessional')) &&
                router.push('/ajustes/equipe')
              }
            />
          )}
          <Row
            icon="time-outline"
            label="Horário de funcionamento"
            detail={`${openDays} dias/semana`}
            href="/ajustes/horarios"
          />
          {profile.serviceMode !== 'fixed' ? (
            <Row
              icon="map-outline"
              label="Regiões e deslocamento"
              detail={serviceAreas.length ? `${serviceAreas.length} ${serviceAreas.length === 1 ? 'bairro' : 'bairros'}` : 'Cadastrar'}
              href="/ajustes/regioes"
            />
          ) : null}
        </Card>

        <SectionLabel>Financeiro</SectionLabel>
        <Card className="py-1">
          <Row
            icon="card-outline"
            label="Taxas de pagamento"
            detail={
              !access.hasCardFees
                ? 'Básico'
                : profile.paymentFees.credit || profile.paymentFees.debit
                  ? `Créd. ${String(profile.paymentFees.credit).replace('.', ',')}%`
                  : 'Não definidas'
            }
            onPress={() => requireFeature(access.hasCardFees, 'cardFees') && router.push('/ajustes/taxas')}
          />
        </Card>

        </View>
        <View style={desktop ? { flex: 1 } : undefined}>
        <SectionLabel>Notificações</SectionLabel>
        <Card className="py-1">
          <View className="flex-row items-center py-3">
            <View className="h-8 w-8 items-center justify-center rounded-full bg-primary-soft">
              <Ionicons name="notifications-outline" size={16} color={colors.primaryDark} />
            </View>
            <View className="ml-3 flex-1">
              <Text className="text-[15px] text-ink">Avisar agendamentos online</Text>
              <Text className="text-[12px] text-muted">
                {!access.hasPush
                  ? 'Disponível a partir do plano Intermediário'
                  : pushStatus ??
                  (pushUnsupportedHere
                    ? 'Indisponível no Expo Go (Android): use a versão de desenvolvimento'
                    : profile.pushNotificationsEnabled
                    ? profile.expoPushToken
                      ? 'Ativo neste aparelho'
                      : 'Ativo, aguardando registro do aparelho'
                    : 'Desligado')}
              </Text>
            </View>
            <Toggle
              label="Avisar agendamentos online"
              value={access.hasPush && profile.pushNotificationsEnabled}
              onChange={(on) => requireFeature(access.hasPush, 'push') && togglePush(on)}
            />
          </View>
          {access.hasPush && profile.pushNotificationsEnabled ? (
            <Pressable accessibilityRole="button" onPress={testPush} disabled={testing} className="border-t border-line py-3 active:opacity-60">
              <Text className="text-[14px] font-medium text-primary-dark">
                {testing ? 'Enviando…' : 'Enviar notificação de teste'}
              </Text>
            </Pressable>
          ) : null}
        </Card>

        <SectionLabel>Comunicação</SectionLabel>
        <Card className="py-1">
          <Row icon="chatbubbles-outline" label="Modelos de mensagem" href="/ajustes/mensagens" />
          <Row icon="checkmark-done-outline" label="Confirmações e lembrete diário" href="/confirmacoes" />
          <Row
            icon="refresh-circle-outline"
            label="Retorno de clientes"
            detail={access.hasRetentionCRM ? `${profile.recallDays} dias` : 'Intermediário'}
            onPress={() => requireFeature(access.hasRetentionCRM, 'retentionCRM') && router.push('/ajustes/retorno')}
          />
          <Row icon="flash-outline" label="Envio automático (WhatsApp)" soon />
        </Card>

        <SectionLabel>Conta</SectionLabel>
        <Card className="py-1">
          {biometric.support.available ? (
            <View className="flex-row items-center py-3">
              <View className="h-8 w-8 items-center justify-center rounded-full bg-primary-soft">
                <Ionicons name={biometric.support.icon} size={16} color={colors.primaryDark} />
              </View>
              <Text className="ml-3 flex-1 text-[15px] text-ink">Entrar com {biometric.support.label}</Text>
              <Toggle
                label={`Entrar com ${biometric.support.label}`}
                value={biometric.enabled}
                onChange={(on) => {
                  if (on) biometric.enable();
                  else biometric.disable();
                }}
              />
            </View>
          ) : null}
          <Row
            icon="flask-outline"
            label={loadingExample ? 'Carregando exemplos…' : 'Carregar dados de exemplo'}
            detail={clients.length ? undefined : 'Recomendado'}
            onPress={loadingExample ? () => {} : askExampleData}
          />
          {exampleCount ? (
            <Row
              icon="trash-outline"
              label={removingExample ? 'Removendo exemplos…' : 'Remover dados de exemplo'}
              detail={`${exampleCount} ${exampleCount === 1 ? 'cliente' : 'clientes'}`}
              onPress={removingExample ? () => {} : askRemoveExamples}
            />
          ) : null}
          <Row
            icon="document-text-outline"
            label="Termos de Uso"
            onPress={() => openLegal('terms')}
          />
          <Row
            icon="shield-checkmark-outline"
            label="Política de Privacidade"
            onPress={() => openLegal('privacy')}
          />
          <Row
            icon="log-out-outline"
            label="Sair"
            detail={session?.user.email}
            onPress={() =>
              confirmAction(
                'Sair da conta?',
                pendingSync
                  ? `${pendingSync === 1 ? 'Há 1 alteração feita sem internet que ainda não foi enviada' : `Há ${pendingSync} alterações feitas sem internet que ainda não foram enviadas`}. Se sair agora, ${pendingSync === 1 ? 'ela será perdida' : 'elas serão perdidas'}. Conecte-se à internet e espere sincronizar antes de sair.`
                  : 'Os dados guardados neste aparelho serão apagados e ele deixa de receber os avisos de agendamento. Você precisará entrar de novo com e-mail e senha (e escolher de novo se quer entrar com digital).',
                signOut,
                pendingSync ? 'Sair e perder' : 'Sair',
              )
            }
          />
        </Card>
        </View>
        </View>
        <Text className={`${desktop ? 'mt-8' : 'mt-4'} text-center text-xs text-muted`}>{appVersionLabel()}</Text>
      </ScrollView>
    </Screen>
  );
}
