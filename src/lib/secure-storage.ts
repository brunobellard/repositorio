// Armazenamento criptografado no celular (login e cópia offline da agenda).
//
// O conteúdo continua no AsyncStorage (que aguenta textos grandes), mas criptografado
// com AES-256-GCM. A chave fica no SecureStore (Keychain no iPhone, Keystore no Android),
// que não tem limite prático para 32 bytes e não sai do aparelho.
//
// Na web não há SecureStore: o armazenamento continua o padrão do navegador.
import AsyncStorage from '@react-native-async-storage/async-storage';
import { AESEncryptionKey, AESSealedData, aesDecryptAsync, aesEncryptAsync } from 'expo-crypto';
import * as SecureStore from 'expo-secure-store';
import { Platform } from 'react-native';

const KEY_NAME = 'bellaflow.storage-key.v1';
/** Valores gravados criptografados começam com este prefixo; os antigos (sem ele) são lidos e regravados. */
export const ENC_PREFIX = 'enc1:';

let keyPromise: Promise<AESEncryptionKey> | null = null;

/** Chave do aparelho: criada uma vez e guardada no SecureStore. */
function storageKey(): Promise<AESEncryptionKey> {
  keyPromise ??= (async () => {
    const saved = await SecureStore.getItemAsync(KEY_NAME);
    if (saved) return AESEncryptionKey.import(saved, 'base64');
    const key = await AESEncryptionKey.generate();
    await SecureStore.setItemAsync(KEY_NAME, await key.encoded('base64'));
    return key;
  })().catch((e) => {
    keyPromise = null; // tenta de novo na próxima vez
    throw e;
  });
  return keyPromise;
}

// UTF-8 <-> bytes sem depender de TextEncoder/TextDecoder no aparelho.
// Rápido de propósito: a cópia local inteira passa por aqui a cada alteração. A versão antiga
// (letra por letra, com push num array) travava a tela por instantes em contas grandes.
export function utf8Encode(s: string): Uint8Array {
  const out = new Uint8Array(s.length * 3); // pior caso: 3 bytes por unidade UTF-16
  let n = 0;
  for (let i = 0; i < s.length; i++) {
    let c = s.charCodeAt(i);
    if (c < 0x80) {
      out[n++] = c;
      continue;
    }
    if (c < 0x800) {
      out[n++] = 0xc0 | (c >> 6);
      out[n++] = 0x80 | (c & 63);
      continue;
    }
    // Par de surrogates (emoji etc.): junta num só código de 4 bytes
    if (c >= 0xd800 && c <= 0xdbff && i + 1 < s.length) {
      const d = s.charCodeAt(i + 1);
      if (d >= 0xdc00 && d <= 0xdfff) {
        c = 0x10000 + ((c - 0xd800) << 10) + (d - 0xdc00);
        i++;
        out[n++] = 0xf0 | (c >> 18);
        out[n++] = 0x80 | ((c >> 12) & 63);
        out[n++] = 0x80 | ((c >> 6) & 63);
        out[n++] = 0x80 | (c & 63);
        continue;
      }
    }
    out[n++] = 0xe0 | (c >> 12);
    out[n++] = 0x80 | ((c >> 6) & 63);
    out[n++] = 0x80 | (c & 63);
  }
  return out.slice(0, n);
}

export function utf8Decode(b: Uint8Array): string {
  const CHUNK = 8192;
  const parts: string[] = [];
  let units: number[] = [];
  const pushUnit = (u: number) => {
    units.push(u);
    if (units.length >= CHUNK) {
      parts.push(String.fromCharCode.apply(null, units));
      units = [];
    }
  };
  for (let i = 0; i < b.length; ) {
    const x = b[i];
    let c: number;
    if (x < 0x80) c = b[i++];
    else if (x < 0xe0) c = ((b[i++] & 31) << 6) | (b[i++] & 63);
    else if (x < 0xf0) c = ((b[i++] & 15) << 12) | ((b[i++] & 63) << 6) | (b[i++] & 63);
    else c = ((b[i++] & 7) << 18) | ((b[i++] & 63) << 12) | ((b[i++] & 63) << 6) | (b[i++] & 63);
    if (c >= 0x10000) {
      c -= 0x10000;
      pushUnit(0xd800 + (c >> 10));
      pushUnit(0xdc00 + (c & 0x3ff));
    } else pushUnit(c);
  }
  if (units.length) parts.push(String.fromCharCode.apply(null, units));
  return parts.join('');
}

async function encrypt(value: string): Promise<string> {
  const sealed = await aesEncryptAsync(utf8Encode(value), await storageKey());
  return ENC_PREFIX + (await sealed.combined('base64'));
}

async function decrypt(stored: string): Promise<string> {
  const sealed = AESSealedData.fromCombined(stored.slice(ENC_PREFIX.length));
  const bytes = (await aesDecryptAsync(sealed, await storageKey())) as Uint8Array;
  return utf8Decode(bytes);
}

const isWeb = Platform.OS === 'web';

/** Mesma interface do AsyncStorage (getItem/setItem/removeItem), com criptografia no celular. */
export const secureStorage = {
  async getItem(key: string): Promise<string | null> {
    const raw = await AsyncStorage.getItem(key);
    if (raw === null || isWeb) return raw;
    if (!raw.startsWith(ENC_PREFIX)) {
      // Gravado antes da criptografia: usa e regrava criptografado
      this.setItem(key, raw).catch(() => {});
      return raw;
    }
    try {
      return await decrypt(raw);
    } catch {
      // Chave perdida (ex: app reinstalado com backup) ou dado corrompido: descarta.
      // No pior caso a pessoa entra de novo e a agenda é baixada outra vez.
      await AsyncStorage.removeItem(key).catch(() => {});
      return null;
    }
  },

  async setItem(key: string, value: string): Promise<void> {
    if (isWeb) return AsyncStorage.setItem(key, value);
    await AsyncStorage.setItem(key, await encrypt(value));
  },

  async removeItem(key: string): Promise<void> {
    await AsyncStorage.removeItem(key);
  },
};
