// Atalhos de teclado (computador): não disparam enquanto a pessoa digita num campo
/** Tecla digitada num campo de texto não é atalho */
export function typingIn(target: EventTarget | null) {
  const el = target as HTMLElement | null;
  return !!el && (el.tagName === 'INPUT' || el.tagName === 'TEXTAREA' || el.isContentEditable);
}
