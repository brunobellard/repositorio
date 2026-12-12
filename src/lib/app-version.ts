// Versão do app e da atualização (EAS Update) que está rodando, para mostrar em Ajustes.
// Ajuda a conferir se uma atualização chegou ao celular e a saber em qual versão alguém está.
import Constants from 'expo-constants';
import * as Updates from 'expo-updates';
import { Platform } from 'react-native';

import { formatDateShort, formatTime } from '@/lib/dates';

export function appVersionLabel(): string {
  const version = Constants.expoConfig?.version;
  let label = version ? `Versão ${version}` : 'Versão';
  // Só no celular: na web e no modo de desenvolvimento não há atualização do EAS
  if (Platform.OS !== 'web' && Updates.isEnabled && !Updates.isEmbeddedLaunch && Updates.createdAt) {
    label += ` · atualizado em ${formatDateShort(Updates.createdAt)} ${formatTime(Updates.createdAt)}`;
  }
  return label;
}
