// Login no computador: painel da marca à direita (cor do tema, logo, frase e a prévia animada do app).
import { ScrollView, Text, View } from 'react-native';

import { AppLogo } from '@/components/app-logo';
import { LoginShowcasePreview } from '@/components/login-showcase-preview';

export function LoginShowcase() {
  return (
    // Rola se a janela for baixa demais (ex.: 1366×768 com a barra do navegador): nada encosta nas bordas
    <ScrollView
      style={{ flex: 1 }}
      className="bg-primary"
      contentContainerStyle={{ flexGrow: 1, alignItems: 'center', justifyContent: 'center', paddingVertical: 40, paddingHorizontal: 32 }}
      // Só decoração: o leitor de tela pula este painel
      aria-hidden
      accessibilityElementsHidden
      importantForAccessibility="no-hide-descendants">
      <View style={{ width: '100%', maxWidth: 460 }}>
        <View className="mb-6 flex-row items-center">
          <View className="rounded-2xl bg-white/90 p-1">
            <AppLogo size={44} />
          </View>
          <Text className="ml-3 text-[22px] font-bold tracking-tight text-on-primary">Bellaflow</Text>
        </View>

        <Text className="text-[28px] font-bold leading-[36px] text-on-primary">
          Sua agenda cheia, seu financeiro organizado e suas clientes encantadas
        </Text>
        <Text className="mt-3 text-[15px] leading-6 text-on-primary opacity-90">
          Agenda, clientes, link de agendamento e financeiro do seu estúdio em um só lugar.
        </Text>

        {/* Prévia animada: Agenda → Link online → Financeiro */}
        <View className="mt-7">
          <LoginShowcasePreview />
        </View>
      </View>
    </ScrollView>
  );
}
