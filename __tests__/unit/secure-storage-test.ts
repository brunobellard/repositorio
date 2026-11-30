// CT-SEG: armazenamento criptografado no celular (src/lib/secure-storage.ts)
import { beforeEach, describe, expect, it, jest } from '@jest/globals';

// AsyncStorage e SecureStore em memória
jest.mock('@react-native-async-storage/async-storage', () =>
  require('@react-native-async-storage/async-storage/jest/async-storage-mock'),
);
const mockSecure = new Map<string, string>();
jest.mock('expo-secure-store', () => ({
  getItemAsync: async (k: string) => mockSecure.get(k) ?? null,
  setItemAsync: async (k: string, v: string) => {
    mockSecure.set(k, v);
  },
}));
// AES falso e reversível (o real é nativo): soma 7 a cada byte; decifrar com outra chave falha
jest.mock('expo-crypto', () => {
  const b64 = (u: Uint8Array) => btoa(String.fromCharCode(...u));
  class Key {
    id: string;
    constructor(keyId: string) {
      this.id = keyId;
    }
    static async generate() {
      return new Key('k1');
    }
    static async import(s: string) {
      return new Key(s);
    }
    async encoded() {
      return this.id;
    }
  }
  class Sealed {
    data: string;
    constructor(sealedData: string) {
      this.data = sealedData;
    }
    static fromCombined(s: string) {
      return new Sealed(s);
    }
    async combined() {
      return this.data;
    }
  }
  return {
    AESEncryptionKey: Key,
    AESSealedData: Sealed,
    aesEncryptAsync: async (bytes: Uint8Array, key: Key) =>
      new Sealed(`${key.id}.${b64(bytes.map((x) => (x + 7) & 255))}`),
    aesDecryptAsync: async (sealed: Sealed, key: Key) => {
      const [keyId, payload] = sealed.data.split('.');
      if (keyId !== key.id) throw new Error('tag inválida');
      return Uint8Array.from(atob(payload), (ch) => ch.charCodeAt(0)).map((x) => (x - 7) & 255);
    },
  };
});

import AsyncStorage from '@react-native-async-storage/async-storage';

import { ENC_PREFIX, secureStorage, utf8Decode, utf8Encode } from '@/lib/secure-storage';

describe('armazenamento criptografado', () => {
  beforeEach(async () => {
    await AsyncStorage.clear();
  });

  it('CT-SEG-01 UTF-8 ida e volta (acentos e emoji)', () => {
    const s = 'Ação, ç, ñ, 💅🏽 e "aspas"';
    expect(utf8Decode(utf8Encode(s))).toBe(s);
    expect(Array.from(utf8Encode('é'))).toEqual([0xc3, 0xa9]);
  });

  it('CT-SEG-02 grava criptografado e lê de volta', async () => {
    await secureStorage.setItem('k', '{"cliente":"Ana Souza"}');
    const raw = (await AsyncStorage.getItem('k'))!;
    expect(raw.startsWith(ENC_PREFIX)).toBe(true);
    expect(raw).not.toContain('Ana Souza');
    expect(await secureStorage.getItem('k')).toBe('{"cliente":"Ana Souza"}');
  });

  it('CT-SEG-03 valor antigo sem criptografia é lido e regravado criptografado', async () => {
    await AsyncStorage.setItem('old', 'texto antigo');
    expect(await secureStorage.getItem('old')).toBe('texto antigo');
    await new Promise((r) => setTimeout(r, 0));
    expect((await AsyncStorage.getItem('old'))!.startsWith(ENC_PREFIX)).toBe(true);
    expect(await secureStorage.getItem('old')).toBe('texto antigo');
  });

  it('CT-SEG-04 dado que não abre com a chave do aparelho é descartado', async () => {
    await AsyncStorage.setItem('bad', `${ENC_PREFIX}outra-chave.AAAA`);
    expect(await secureStorage.getItem('bad')).toBeNull();
    expect(await AsyncStorage.getItem('bad')).toBeNull();
  });
});
