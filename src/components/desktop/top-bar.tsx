// Computador: barra de cima com busca de clientes, pedidos pelo link, link de agendamento e "Novo agendamento".
// Atalhos: N = novo agendamento, / = buscar cliente.
import Ionicons from '@expo/vector-icons/Ionicons';
import { router } from 'expo-router';
import { type ComponentRef, useEffect, useRef, useState } from 'react';
import { Pressable, Text, TextInput, useWindowDimensions, View } from 'react-native';

import { pendingOnlineRequests } from '@/components/agenda/online-requests';
import { shareBookingLink, useBookingLink } from '@/components/share-link-button';
import { useStore } from '@/data/store';
import { usePlanAccess } from '@/hooks/usePlanAccess';
import { typingIn } from '@/lib/typing-in';
import { requireFeature } from '@/lib/upgrade';
import { colors } from '@/theme/colors';

export function TopBar() {
  const { appointments, profile } = useStore();
  const access = usePlanAccess();
  const link = useBookingLink();
  const pending = pendingOnlineRequests(appointments).length;
  const [query, setQuery] = useState('');
  // Tela estreita (ex.: 1024 px com o menu lateral): texto de exemplo curto, para caber inteiro
  const narrow = useWindowDimensions().width < 1200;
  // Botão do link só com o ícone (tela estreita): o nome aparece ao passar o mouse (title do navegador)
  const linkRef = useRef<ComponentRef<typeof Pressable>>(null);
  useEffect(() => {
    const el = linkRef.current as unknown as HTMLElement | null;
    if (el && typeof el.setAttribute === 'function') {
      if (narrow) el.setAttribute('title', 'Copiar link de agendamento');
      else el.removeAttribute('title');
    }
  }, [narrow, link]);
  const searchRef = useRef<ComponentRef<typeof TextInput>>(null);

  useEffect(() => {
    if (typeof document === 'undefined') return;
    const onKey = (e: KeyboardEvent) => {
      if (e.ctrlKey || e.metaKey || e.altKey || typingIn(e.target)) return;
      if (e.key === 'n' || e.key === 'N') {
        e.preventDefault();
        router.push('/agendamento/novo');
      } else if (e.key === '/') {
        e.preventDefault();
        searchRef.current?.focus();
      }
    };
    document.addEventListener('keydown', onKey);
    return () => document.removeEventListener('keydown', onKey);
  }, []);

  function search() {
    const q = query.trim();
    router.navigate({ pathname: '/clientes', params: q ? { q } : {} });
    setQuery('');
  }

  return (
    <View
      style={{ borderBottomWidth: 1, borderBottomColor: colors.line }}
      className="flex-row items-center justify-between gap-3 bg-surface px-6 py-3">
      {/* A busca fica com todo o espaço que sobra (até 420 px), sem dividir com um espaçador: a 1024 px o texto não corta */}
      <View
        className="flex-row items-center rounded-xl border border-line bg-bg px-3"
        style={{ flexGrow: 1, flexShrink: 1, flexBasis: 0, minWidth: 150, maxWidth: 420 }}>
        <Ionicons name="search" size={16} color={colors.muted} />
        <TextInput
          ref={searchRef}
          value={query}
          onChangeText={setQuery}
          onSubmitEditing={search}
          placeholder={narrow ? 'Buscar cliente' : 'Buscar cliente por nome ou telefone'}
          placeholderTextColor={colors.muted}
          accessibilityLabel="Buscar cliente"
          returnKeyType="search"
          className="ml-2 flex-1 py-2 text-[14px] text-ink"
          style={{ outlineStyle: 'none', minWidth: 0 } as object}
        />
        {/* Atalho "/" num selo à parte, fora do texto de exemplo */}
        {query ? null : (
          <Text className="ml-2 rounded border border-line px-1.5 text-[11px] font-semibold text-muted">/</Text>
        )}
      </View>

      <View className="flex-row items-center gap-3">

      {pending ? (
        <Pressable
          accessibilityRole="button"
          accessibilityLabel={`${pending} ${pending === 1 ? 'pedido' : 'pedidos'} pelo link aguardando`}
          onPress={() => router.navigate('/')}
          className="flex-row items-center rounded-xl bg-[#FBF1E1] px-3 py-2 active:opacity-70">
          <Ionicons name="globe-outline" size={16} color="#8A5A12" />
          {/* Tela estreita: "2 pedidos", sem "pelo link", para os botões caberem a 1024 px (BUG-041) */}
          <Text className="ml-1.5 text-[13px] font-semibold text-[#8A5A12]">
            {pending} {pending === 1 ? 'pedido' : 'pedidos'}
            {narrow ? '' : ' pelo link'}
          </Text>
        </Pressable>
      ) : null}

      {link ? (
        <Pressable
          accessibilityRole="button"
          accessibilityLabel="Copiar link de agendamento"
          onPress={() =>
            requireFeature(access.hasPublicLink, 'publicLink') && shareBookingLink(link, profile.businessName, 'desktop_topbar')
          }
          ref={linkRef}
          className="flex-row items-center rounded-xl border border-line px-3 py-2 hover:bg-bg active:opacity-70">
          <Ionicons name="link-outline" size={16} color={colors.ink} />
          {/* Tela estreita: só o ícone (o nome aparece ao passar o mouse) */}
          {narrow ? null : <Text className="ml-1.5 text-[13px] font-medium text-ink">Link de agendamento</Text>}
        </Pressable>
      ) : null}

      <Pressable
        accessibilityRole="button"
        accessibilityLabel="Novo agendamento (atalho N)"
        onPress={() => router.push('/agendamento/novo')}
        style={{ backgroundColor: colors.primary }}
        className="flex-row items-center rounded-xl px-4 py-2 active:opacity-80">
        <Ionicons name="add" size={18} color="#fff" />
        <Text className="ml-1 text-[14px] font-semibold text-white">Novo agendamento</Text>
        <Text className="ml-2 rounded bg-white/20 px-1.5 text-[11px] font-semibold text-white">N</Text>
      </Pressable>
      </View>
    </View>
  );
}
