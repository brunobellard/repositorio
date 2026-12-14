// Login no computador: painel da marca à direita (cor do tema, logo, frase e um exemplo de resumo do dia).
import Ionicons from '@expo/vector-icons/Ionicons';
import { Text, View } from 'react-native';

import { AppLogo } from '@/components/app-logo';
import { colors } from '@/theme/colors';

/** Exemplo ilustrativo (não são dados reais) */
const SAMPLE = [
  { time: '09:00', name: 'Camila', service: 'Design de sobrancelha', price: 'R$ 70' },
  { time: '10:30', name: 'Juliana', service: 'Manicure + pedicure', price: 'R$ 95' },
  { time: '14:00', name: 'Fernanda', service: 'Alongamento de cílios', price: 'R$ 180' },
];

export function LoginShowcase() {
  return (
    <View
      className="flex-1 items-center justify-center bg-primary px-12"
      // Só decoração: o leitor de tela pula este painel
      aria-hidden
      accessibilityElementsHidden
      importantForAccessibility="no-hide-descendants">
      <View style={{ width: '100%', maxWidth: 460 }}>
        <View className="mb-8 flex-row items-center">
          <View className="rounded-2xl bg-white/90 p-1">
            <AppLogo size={44} />
          </View>
          <Text className="ml-3 text-[22px] font-bold tracking-tight text-on-primary">Bellaflow</Text>
        </View>

        <Text className="text-[32px] font-bold leading-[40px] text-on-primary">
          Sua agenda cheia, seu financeiro organizado e suas clientes encantadas
        </Text>
        <Text className="mt-3 text-[15px] leading-6 text-on-primary opacity-90">
          Agenda, clientes, link de agendamento e financeiro do seu estúdio em um só lugar.
        </Text>

        {/* Cartão ilustrativo: um dia no Bellaflow */}
        <View
          className="mt-10 rounded-2xl bg-surface p-5"
          style={{ boxShadow: '0 12px 32px rgba(42, 35, 38, 0.18)' }}>
          <View className="mb-3 flex-row items-center justify-between">
            <Text className="text-[13px] font-semibold uppercase tracking-wider text-muted">Hoje</Text>
            <View className="flex-row items-center rounded-full bg-primary-soft px-2.5 py-1">
              <Ionicons name="trending-up" size={13} color={colors.primaryDark} />
              <Text className="ml-1 text-[12px] font-semibold text-primary-dark">Recebido R$ 165</Text>
            </View>
          </View>
          {SAMPLE.map((s, i) => (
            <View key={s.time} className={`flex-row items-center py-2.5 ${i ? 'border-t border-line' : ''}`}>
              <Text style={{ width: 52 }} className="text-[13px] font-semibold text-ink">
                {s.time}
              </Text>
              <View className="mr-3 h-8 w-1 rounded-full bg-primary" />
              <View className="flex-1">
                <Text className="text-[14px] font-medium text-ink">{s.name}</Text>
                <Text className="text-[12px] text-muted">{s.service}</Text>
              </View>
              <Text className="text-[13px] text-ink">{s.price}</Text>
            </View>
          ))}
          <View className="mt-3 flex-row gap-2">
            <View className="flex-1 rounded-xl bg-bg px-3 py-2">
              <Text className="text-[11px] text-muted">Atendimentos</Text>
              <Text className="text-[16px] font-bold text-ink">3</Text>
            </View>
            <View className="flex-1 rounded-xl bg-bg px-3 py-2">
              <Text className="text-[11px] text-muted">Previsto</Text>
              <Text className="text-[16px] font-bold text-ink">R$ 345</Text>
            </View>
            <View className="flex-1 rounded-xl bg-bg px-3 py-2">
              <Text className="text-[11px] text-muted">Pelo link</Text>
              <Text className="text-[16px] font-bold text-ink">2</Text>
            </View>
          </View>
        </View>
      </View>
    </View>
  );
}
