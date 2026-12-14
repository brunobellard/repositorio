// Login no computador: painel da marca à direita (cor do tema, logo, frase e a prévia animada do app).
import { ScrollView, Text, useWindowDimensions, View } from 'react-native';

import { AppLogo } from '@/components/app-logo';
import { LoginShowcasePreview } from '@/components/login-showcase-preview';

export function LoginShowcase() {
  // Janelas baixas (notebook 1366×768): título menor e espaços mais curtos, para caber sem rolar
  const { height } = useWindowDimensions();
  const short = height < 860;
  return (
    // Rola se a janela for baixa demais (ex.: 1366×768 com a barra do navegador): nada encosta nas bordas
    <ScrollView
      style={{ flex: 1 }}
      className="bg-primary"
      contentContainerStyle={{ flexGrow: 1, alignItems: 'center', justifyContent: 'center', paddingVertical: short ? 24 : 40, paddingHorizontal: 32 }}
      // Só decoração: o leitor de tela pula este painel
      aria-hidden
      accessibilityElementsHidden
      importantForAccessibility="no-hide-descendants">
      <View style={{ width: '100%', maxWidth: 460 }}>
        <View className={`${short ? 'mb-4' : 'mb-6'} flex-row items-center`}>
          <View className="rounded-2xl bg-white/90 p-1">
            <AppLogo size={44} />
          </View>
          <Text className="ml-3 text-[22px] font-bold tracking-tight text-on-primary">Bellaflow</Text>
        </View>

        <Text
          className="font-bold text-on-primary"
          style={short ? { fontSize: 24, lineHeight: 30 } : { fontSize: 30, lineHeight: 38 }}>
          Sua agenda cheia, seu financeiro organizado e suas clientes encantadas
        </Text>
        <Text className={`${short ? 'mt-2' : 'mt-3'} text-[15px] leading-6 text-on-primary opacity-90`}>
          Agenda, clientes, link de agendamento e financeiro do seu estúdio em um só lugar.
        </Text>

        {/* Prévia animada: Agenda → Link online → Financeiro */}
        <View className={short ? 'mt-4' : 'mt-7'}>
          <LoginShowcasePreview />
        </View>
      </View>
    </ScrollView>
  );
}
