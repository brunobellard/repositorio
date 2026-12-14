// Login no computador: prévia animada do Bellaflow (Agenda → Link online → Financeiro), com um cursor
// que "usa" o app sozinho. Tudo é ilustrativo (não são dados reais) e cada cena dura SCENE_MS.
import Ionicons from '@expo/vector-icons/Ionicons';
import { useEffect, useState } from 'react';
import { AccessibilityInfo, Animated, Easing, type LayoutChangeEvent, Pressable, Text, View } from 'react-native';

import { colors } from '@/theme/colors';

const SCENE_MS = 3500;
const TABS = ['Agenda', 'Link online', 'Financeiro'] as const;
const GREEN = '#15803D';

// Medidas fixas: o cursor sabe onde está cada coisa sem medir os elementos
const TAB_H = 42;
const BODY_H = 252;
const PAD = 16;
const ROW_H = 52;
const CHIP_Y = TAB_H + 136; // centro da linha de horários na cena do link

const SAMPLE = [
  { time: '09:00', name: 'Camila', service: 'Design de sobrancelha', price: 'R$ 70' },
  { time: '10:30', name: 'Juliana', service: 'Manicure + pedicure', price: 'R$ 95' },
  { time: '14:00', name: 'Fernanda', service: 'Alongamento de cílios', price: 'R$ 180' },
];
const SLOTS = ['09:30', '11:00', '14:00', '16:30'];
const BARS = [0.35, 0.55, 0.3, 0.7, 0.5, 0.85, 1];

/** Animação com timing e curva suave (no navegador não há driver nativo) */
const ease = (v: Animated.Value | Animated.ValueXY, toValue: number | { x: number; y: number }, duration: number) =>
  Animated.timing(v, { toValue, duration, easing: Easing.inOut(Easing.cubic), useNativeDriver: false });

export function LoginShowcasePreview() {
  const [scene, setScene] = useState(0);
  // Muda a cada clique manual: reinicia o ciclo a partir da aba clicada
  const [run, setRun] = useState(0);
  const [width, setWidth] = useState(0);
  const [done, setDone] = useState(false); // cena 1: Camila concluída
  const [picked, setPicked] = useState(false); // cena 2: horário escolhido
  const [balance, setBalance] = useState(0); // cena 3: saldo subindo
  const [reduceMotion, setReduceMotion] = useState(false);

  const [cursor] = useState(() => new Animated.ValueXY({ x: 60, y: 120 }));
  const [press] = useState(() => new Animated.Value(1));
  const [toast] = useState(() => new Animated.Value(0));
  const [grow] = useState(() => new Animated.Value(0));

  useEffect(() => {
    let alive = true;
    AccessibilityInfo.isReduceMotionEnabled()
      .then((v) => alive && setReduceMotion(v))
      .catch(() => {});
    return () => {
      alive = false;
    };
  }, []);

  // Saldo acompanha a barra crescendo (0 → R$ 345)
  useEffect(() => {
    const id = grow.addListener(({ value }) => setBalance(Math.round(value * 345)));
    return () => grow.removeListener(id);
  }, [grow]);

  useEffect(() => {
    if (!width) return;
    const timers: ReturnType<typeof setTimeout>[] = [];
    const at = (ms: number, fn: () => void) => timers.push(setTimeout(fn, ms));
    const click = () =>
      Animated.sequence([ease(press, 0.75, 110), ease(press, 1, 140)]).start();
    const tabCenter = (i: number) => ({ x: (width * (i + 0.5)) / TABS.length, y: TAB_H / 2 });
    const next = (scene + 1) % TABS.length;

    // Começo de cada cena: estado limpo (ou, sem animação, já o resultado de cada cena)
    toast.setValue(reduceMotion ? 1 : 0);
    grow.setValue(reduceMotion ? 1 : 0);
    at(0, () => {
      setDone(reduceMotion);
      setPicked(reduceMotion);
    });

    if (reduceMotion) {
      // Sem animação: troca de aba mais devagar
      at(SCENE_MS * 2, () => setScene(next));
      return () => timers.forEach(clearTimeout);
    }

    if (scene === 0) {
      // Cursor vai até a Camila, clica e o atendimento vira "Concluído"
      at(150, () => ease(cursor, { x: width - 70, y: TAB_H + PAD + ROW_H / 2 }, 800).start());
      at(1000, () => {
        click();
        setDone(true);
      });
    } else if (scene === 1) {
      // Visão da cliente: escolhe o horário das 14:00 e chega o aviso de novo pedido
      at(150, () => ease(cursor, { x: PAD + ((width - PAD * 2) * 2.5) / SLOTS.length, y: CHIP_Y }, 800).start());
      at(1000, () => {
        click();
        setPicked(true);
      });
      at(1350, () => Animated.spring(toast, { toValue: 1, useNativeDriver: false, friction: 7 }).start());
    } else {
      // Financeiro: barras crescem e o saldo sobe
      at(150, () => ease(cursor, { x: width * 0.62, y: TAB_H + 150 }, 900).start());
      at(250, () => ease(grow, 1, 1400).start());
    }
    // Fim da cena: cursor vai até a próxima aba e clica
    at(SCENE_MS - 750, () => ease(cursor, tabCenter(next), 600).start());
    at(SCENE_MS - 100, click);
    at(SCENE_MS, () => setScene(next));
    return () => {
      timers.forEach(clearTimeout);
      cursor.stopAnimation();
      press.stopAnimation();
      toast.stopAnimation();
      grow.stopAnimation();
    };
  }, [scene, run, width, reduceMotion, cursor, press, toast, grow]);

  const pickTab = (i: number) => {
    setScene(i);
    setRun((r) => r + 1);
  };

  return (
    <View>
      <View
        onLayout={(e: LayoutChangeEvent) => setWidth(e.nativeEvent.layout.width)}
        className="overflow-hidden rounded-2xl bg-surface"
        style={{ boxShadow: '0 12px 32px rgba(42, 35, 38, 0.18)' }}>
        {/* Abas do app simulado */}
        <View style={{ height: TAB_H }} className="flex-row border-b border-line bg-bg">
          {TABS.map((t, i) => (
            <Pressable
              key={t}
              onPress={() => pickTab(i)}
              className="flex-1 items-center justify-center"
              style={{ borderBottomWidth: 2, borderBottomColor: scene === i ? colors.primary : 'transparent' }}>
              <Text className={`text-[13px] ${scene === i ? 'font-semibold text-primary-dark' : 'text-muted'}`}>{t}</Text>
            </Pressable>
          ))}
        </View>

        <View style={{ height: BODY_H, paddingHorizontal: PAD, paddingTop: PAD }}>
          {scene === 0 ? <AgendaScene done={done} /> : null}
          {scene === 1 ? <LinkScene picked={picked} toast={toast} /> : null}
          {scene === 2 ? <FinanceScene grow={grow} balance={balance} /> : null}
        </View>

        {/* Cursor virtual */}
        {width && !reduceMotion ? (
          <Animated.View
            pointerEvents="none"
            style={{
              position: 'absolute',
              left: -4,
              top: -3,
              transform: [{ translateX: cursor.x }, { translateY: cursor.y }, { scale: press }],
            }}>
            <Ionicons
              name="navigate"
              size={22}
              color={colors.primaryDark}
              style={{
                transform: [{ rotate: '-90deg' }],
                textShadowColor: 'rgba(255, 255, 255, 0.95)',
                textShadowOffset: { width: 0, height: 0 },
                textShadowRadius: 3,
              }}
            />
          </Animated.View>
        ) : null}
      </View>

      {/* Qual cena está passando */}
      <View className="mt-4 flex-row justify-center gap-2">
        {TABS.map((t, i) => (
          <Pressable
            key={t}
            onPress={() => pickTab(i)}
            hitSlop={6}
            style={{ width: scene === i ? 28 : 10 }}
            className={`h-1.5 rounded-full ${scene === i ? 'bg-white' : 'bg-white/40'}`}
          />
        ))}
      </View>
    </View>
  );
}

function AgendaScene({ done }: { done: boolean }) {
  return (
    <View>
      {SAMPLE.map((s, i) => {
        const finished = i === 0 && done;
        return (
          <View
            key={s.time}
            style={{ height: ROW_H }}
            className={`flex-row items-center ${i ? 'border-t border-line' : ''}`}>
            <Text style={{ width: 48 }} className="text-[13px] font-semibold text-ink">
              {s.time}
            </Text>
            <View className="mr-3 h-8 w-1 rounded-full" style={{ backgroundColor: finished ? GREEN : colors.primary }} />
            <View className="flex-1">
              <Text className="text-[14px] font-medium text-ink">{s.name}</Text>
              <Text numberOfLines={1} className="text-[12px] text-muted">
                {s.service}
              </Text>
            </View>
            {finished ? (
              <View className="flex-row items-center rounded-full px-2 py-0.5" style={{ backgroundColor: '#E8F3EC' }}>
                <Ionicons name="checkmark-circle" size={12} color={GREEN} />
                <Text style={{ color: GREEN }} className="ml-1 text-[11px] font-semibold">
                  Concluído • {s.price}
                </Text>
              </View>
            ) : (
              <View className="rounded-full bg-primary-soft px-2 py-0.5">
                <Text className="text-[11px] font-semibold text-primary-dark">Confirmado</Text>
              </View>
            )}
          </View>
        );
      })}
      <Text className="mt-2 text-[12px] text-muted">3 atendimentos hoje · R$ 345 previsto</Text>
    </View>
  );
}

function LinkScene({ picked, toast }: { picked: boolean; toast: Animated.Value }) {
  return (
    <View>
      <Text className="text-[12px] text-muted">Agendar com Estúdio Bella</Text>
      <View style={{ height: 48 }} className="mt-2 flex-row items-center rounded-xl border border-primary bg-primary-soft px-3">
        <Ionicons name="sparkles-outline" size={16} color={colors.primaryDark} />
        <Text className="ml-2 flex-1 text-[14px] font-semibold text-ink">Design de sobrancelha</Text>
        <Text className="text-[13px] font-semibold text-primary-dark">R$ 70</Text>
      </View>
      <Text className="mt-4 text-[12px] font-semibold uppercase tracking-wider text-muted">Sexta, 18 · horários</Text>
      <View style={{ height: 32 }} className="mt-2 flex-row gap-2">
        {SLOTS.map((s, i) => {
          const on = picked && i === 2;
          return (
            <View
              key={s}
              className={`flex-1 items-center justify-center rounded-full border ${on ? 'border-primary bg-primary' : 'border-line bg-surface'}`}>
              <Text className={`text-[13px] font-semibold ${on ? 'text-on-primary' : 'text-ink'}`}>{s}</Text>
            </View>
          );
        })}
      </View>
      {/* Aviso que chega para o estúdio */}
      <Animated.View
        style={{
          opacity: toast,
          transform: [{ translateY: toast.interpolate({ inputRange: [0, 1], outputRange: [12, 0] }) }],
          boxShadow: '0 8px 20px rgba(42, 35, 38, 0.16)',
        }}
        className="mt-4 flex-row items-center self-start rounded-xl border border-line bg-surface px-3 py-2">
        <View className="h-7 w-7 items-center justify-center rounded-full bg-primary-soft">
          <Ionicons name="notifications" size={14} color={colors.primaryDark} />
        </View>
        <View className="ml-2">
          <Text className="text-[13px] font-semibold text-ink">Novo pedido pelo link!</Text>
          <Text className="text-[11px] text-muted">Ana · sexta, 14:00</Text>
        </View>
      </Animated.View>
    </View>
  );
}

function FinanceScene({ grow, balance }: { grow: Animated.Value; balance: number }) {
  return (
    <View>
      <View className="flex-row items-end justify-between">
        <View>
          <Text className="text-[12px] text-muted">Recebido no mês</Text>
          <Text className="text-[24px] font-bold" style={{ color: GREEN }}>
            R$ {balance},00
          </Text>
        </View>
        <View className="flex-row items-center rounded-full px-2 py-0.5" style={{ backgroundColor: '#E8F3EC' }}>
          <Ionicons name="trending-up" size={12} color={GREEN} />
          <Text style={{ color: GREEN }} className="ml-1 text-[11px] font-semibold">
            +18% no mês
          </Text>
        </View>
      </View>
      <View style={{ height: 110 }} className="mt-3 flex-row items-end gap-2 border-b border-line">
        {BARS.map((b, i) => (
          <Animated.View
            key={i}
            style={{
              flex: 1,
              height: grow.interpolate({ inputRange: [0, 1], outputRange: [2, b * 104] }),
              backgroundColor: i === BARS.length - 1 ? colors.primary : colors.primarySoft,
              borderTopLeftRadius: 4,
              borderTopRightRadius: 4,
            }}
          />
        ))}
      </View>
      <View className="mt-1 flex-row">
        {['S', 'T', 'Q', 'Q', 'S', 'S', 'D'].map((d, i) => (
          <Text key={i} className="flex-1 text-center text-[10px] text-muted">
            {d}
          </Text>
        ))}
      </View>
    </View>
  );
}
