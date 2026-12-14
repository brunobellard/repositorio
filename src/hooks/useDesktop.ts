// Computador: navegador com tela larga. Muda a apresentação (menu lateral, colunas, painéis),
// nunca as funcionalidades. No celular e no tablet estreito, o app segue como sempre.
import { Platform, useWindowDimensions } from 'react-native';

export const DESKTOP_MIN_WIDTH = 1024;

export function useDesktop(): boolean {
  const { width } = useWindowDimensions();
  return Platform.OS === 'web' && width >= DESKTOP_MIN_WIDTH;
}
