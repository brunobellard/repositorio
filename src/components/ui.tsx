import Ionicons from '@expo/vector-icons/Ionicons';
import type { ComponentProps, ReactNode } from 'react';
import { ActivityIndicator, type LayoutChangeEvent, Pressable, Switch, Text, TextInput, View, type TextInputProps } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { OfflineBanner } from '@/components/offline-banner';
import { initials } from '@/lib/format';
import { colors, statusInfo } from '@/theme/colors';
import type { AppointmentStatus } from '@/types';

export type IconName = ComponentProps<typeof Ionicons>['name'];

/** Container das abas: fundo off-white + espaço do topo (notch). */
export function Screen({ children }: { children: ReactNode }) {
  const insets = useSafeAreaInsets();
  return (
    <View className="flex-1 bg-bg" style={{ paddingTop: insets.top }}>
      {/* Aviso de modo offline / sincronização, logo abaixo da barra de status */}
      <OfflineBanner />
      {children}
    </View>
  );
}

export function ScreenTitle({
  title,
  subtitle,
  right,
  above,
}: {
  title: string;
  subtitle?: string;
  right?: ReactNode;
  /** No lugar do subtítulo: um conteúdo próprio (ex.: seletor de mês) */
  above?: ReactNode;
}) {
  return (
    <View className="flex-row items-end justify-between px-5 pb-3 pt-2">
      <View className="flex-1">
        {above ?? (subtitle ? <Text className="text-sm text-muted">{subtitle}</Text> : null)}
        <Text className="text-[28px] font-bold tracking-tight text-ink">{title}</Text>
      </View>
      {right}
    </View>
  );
}

export function Card({ children, className = '' }: { children: ReactNode; className?: string }) {
  return (
    <View className={`rounded-card border border-line bg-surface p-4 ${className}`}>{children}</View>
  );
}

export function SectionLabel({ children, onLayout }: { children: ReactNode; onLayout?: (e: LayoutChangeEvent) => void }) {
  return (
    <Text onLayout={onLayout} className="mb-2 mt-5 text-xs font-semibold uppercase tracking-wider text-muted">
      {children}
    </Text>
  );
}

export function StatusPill({ status, size = 'sm' }: { status: AppointmentStatus; size?: 'sm' | 'md' }) {
  const s = statusInfo[status];
  return (
    <View className={`flex-row items-center self-start rounded-full ${s.bgClass} ${size === 'sm' ? 'px-2 py-0.5' : 'px-3 py-1'}`}>
      <View className="mr-1.5 h-1.5 w-1.5 rounded-full" style={{ backgroundColor: s.color }} />
      <Text className={`font-semibold ${s.text} ${size === 'sm' ? 'text-[11px]' : 'text-xs'}`}>
        {s.label}
      </Text>
    </View>
  );
}

export function Chip({
  label,
  selected,
  onPress,
  sublabel,
}: {
  label: string;
  selected?: boolean;
  onPress?: () => void;
  sublabel?: string;
}) {
  return (
    <Pressable
      onPress={onPress}
      accessibilityRole="button"
      accessibilityLabel={sublabel ? `${label}, ${sublabel}` : label}
      accessibilityState={{ selected: !!selected }}
      className={`mb-2 mr-2 rounded-full border px-4 py-2 ${
        selected ? 'border-primary bg-primary-soft' : 'border-line bg-surface'
      }`}>
      <Text className={`text-sm font-medium ${selected ? 'text-primary-dark' : 'text-ink'}`}>{label}</Text>
      {sublabel ? <Text className="text-[11px] text-muted">{sublabel}</Text> : null}
    </Pressable>
  );
}

export function Segmented<T extends string>({
  options,
  value,
  onChange,
  fit = false,
}: {
  options: { value: T; label: string }[];
  value: T;
  onChange: (v: T) => void;
  /** Cada opção com a largura do próprio texto (em vez de partes iguais): para caber em espaço apertado */
  fit?: boolean;
}) {
  return (
    <View accessibilityRole="tablist" className="flex-row rounded-full bg-line/70 p-1">
      {options.map((o) => (
        <Pressable
          key={o.value}
          onPress={() => onChange(o.value)}
          accessibilityRole="tab"
          accessibilityLabel={o.label}
          accessibilityState={{ selected: value === o.value }}
          aria-selected={value === o.value}
          className={`${fit ? 'px-2.5' : 'flex-1 px-3'} items-center rounded-full py-1.5 ${value === o.value ? 'bg-surface' : ''}`}>
          {/* Nunca quebra em duas linhas (ex: "Sem/ana" com a fonte do celular maior) */}
          <Text
            numberOfLines={1}
            maxFontSizeMultiplier={1.2}
            className={`text-[13px] font-semibold ${value === o.value ? 'text-ink' : 'text-muted'}`}>
            {o.label}
          </Text>
        </Pressable>
      ))}
    </View>
  );
}

export function Button({
  title,
  onPress,
  variant = 'primary',
  icon,
  disabled,
  loading,
}: {
  title: string;
  onPress?: () => void;
  variant?: 'primary' | 'secondary' | 'whatsapp' | 'danger';
  icon?: IconName;
  disabled?: boolean;
  /** Mostra um indicador de carregamento no lugar do ícone e bloqueia o toque */
  loading?: boolean;
}) {
  const styles = {
    primary: { box: 'bg-primary', text: 'text-on-primary', icon: colors.onPrimary },
    secondary: { box: 'border border-line bg-surface', text: 'text-ink', icon: colors.ink },
    whatsapp: { box: 'bg-[#1C7A4B]', text: 'text-white', icon: '#fff' },
    danger: { box: 'border border-line bg-surface', text: 'text-[#B2474F]', icon: '#B2474F' },
  }[variant];
  return (
    <Pressable
      onPress={onPress}
      disabled={disabled || loading}
      accessibilityRole="button"
      accessibilityLabel={title}
      accessibilityState={{ disabled: !!(disabled || loading), busy: !!loading }}
      className={`flex-row items-center justify-center rounded-2xl px-4 py-3.5 active:opacity-80 ${styles.box} ${disabled ? 'opacity-40' : ''}`}>
      {loading ? (
        <ActivityIndicator size="small" color={styles.icon} style={{ marginRight: 8 }} />
      ) : icon ? (
        <Ionicons name={icon} size={18} color={styles.icon} style={{ marginRight: 8 }} />
      ) : null}
      <Text className={`text-[15px] font-semibold ${styles.text}`}>{title}</Text>
    </Pressable>
  );
}

export function Avatar({ name, size = 40 }: { name: string; size?: number }) {
  return (
    <View
      className="items-center justify-center rounded-full bg-primary-soft"
      style={{ width: size, height: size }}>
      <Text className="font-semibold text-primary-dark" style={{ fontSize: size * 0.36 }}>
        {initials(name)}
      </Text>
    </View>
  );
}

/** compact: campo de 44 px de altura (login no computador, para caber sem rolar) */
export function Field({ label, compact, ...props }: TextInputProps & { label: string; compact?: boolean }) {
  return (
    <View className="mb-3">
      <Text className={`${compact ? 'mb-1' : 'mb-1.5'} text-[13px] font-medium text-muted`}>{label}</Text>
      <TextInput
        // Leitor de tela anuncia o nome do campo ("E-mail"), não o exemplo do placeholder
        accessibilityLabel={label}
        placeholderTextColor={colors.muted}
        style={compact ? { height: 44 } : undefined}
        className={`rounded-2xl border border-line bg-surface px-4 ${compact ? 'py-2' : 'py-3'} text-[15px] text-ink`}
        {...props}
      />
    </View>
  );
}

export function SearchBar(props: TextInputProps) {
  return (
    <View className="mx-5 mb-3 flex-row items-center rounded-2xl border border-line bg-surface px-3">
      <Ionicons name="search" size={18} color={colors.muted} />
      <TextInput
        accessibilityLabel={props.placeholder ?? 'Buscar'}
        placeholderTextColor={colors.muted}
        className="flex-1 px-2 py-3 text-[15px] text-ink"
        {...props}
      />
    </View>
  );
}

export function Fab({
  onPress,
  icon = 'add',
  label = 'Adicionar',
  text,
}: {
  onPress: () => void;
  icon?: IconName;
  /** O que o botão faz, para o leitor de tela (o botão só tem ícone) */
  label?: string;
  /** Texto visível ao lado do ícone (ex.: "Despesa"): o botão vira uma pílula */
  text?: string;
}) {
  return (
    <Pressable
      onPress={onPress}
      accessibilityRole="button"
      accessibilityLabel={label}
      className={`absolute bottom-6 right-5 h-14 flex-row items-center justify-center rounded-full bg-primary active:opacity-80 ${text ? 'px-5' : 'w-14'}`}
      style={{
        shadowColor: colors.primaryDark,
        shadowOpacity: 0.3,
        shadowRadius: 12,
        shadowOffset: { width: 0, height: 6 },
        elevation: 6,
      }}>
      <Ionicons name={icon} size={text ? 22 : 28} color={colors.onPrimary} />
      {text ? <Text className="ml-1.5 text-[15px] font-semibold text-on-primary">{text}</Text> : null}
    </Pressable>
  );
}

/**
 * Estado vazio: ícone fino sobre fundo suave, título, explicação opcional e um botão de ação.
 * `text` é o título (nome mantido por compatibilidade).
 */
export function EmptyState({
  icon,
  text,
  subtitle,
  actionLabel,
  onAction,
  compact,
}: {
  icon: IconName;
  text: string;
  subtitle?: string;
  actionLabel?: string;
  onAction?: () => void;
  /** Versão menor, para aparecer junto de outro conteúdo (ex: acima da linha do tempo) */
  compact?: boolean;
}) {
  return (
    <View className={`items-center px-6 ${compact ? 'py-5' : 'py-10'}`}>
      <View
        className={`mb-3 items-center justify-center rounded-full bg-primary-soft ${compact ? 'h-12 w-12' : 'h-16 w-16'}`}>
        <Ionicons name={icon} size={compact ? 22 : 28} color={colors.primary} />
      </View>
      <Text className="text-center text-[15px] font-semibold text-ink">{text}</Text>
      {subtitle ? <Text className="mt-1 text-center text-[13px] leading-5 text-muted">{subtitle}</Text> : null}
      {actionLabel && onAction ? (
        <Pressable
          onPress={onAction}
          accessibilityRole="button"
          className="mt-4 flex-row items-center rounded-full bg-primary px-4 py-2.5 active:opacity-80">
          <Text className="text-[14px] font-semibold text-on-primary">{actionLabel}</Text>
        </Pressable>
      ) : null}
    </View>
  );
}

/** Interruptor liga/desliga nas cores do app (no navegador também). */
export function Toggle({ value, onChange, label }: { value: boolean; onChange: (v: boolean) => void; label: string }) {
  // activeThumbColor/activeTrackColor são do react-native-web; no celular são ignorados
  const webColors = { activeThumbColor: '#fff', activeTrackColor: colors.primary } as object;
  return (
    <Switch
      value={value}
      onValueChange={onChange}
      accessibilityLabel={label}
      trackColor={{ true: colors.primary, false: colors.line }}
      thumbColor="#fff"
      ios_backgroundColor={colors.line}
      {...webColors}
    />
  );
}
