import * as ExpoCrypto from 'expo-crypto';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { gcm } from '@noble/ciphers/aes';

const KEY_PREFIX = 'room_key:';

function uint8ArrayToBase64Url(bytes: Uint8Array): string {
  let binary = '';
  for (let i = 0; i < bytes.length; i++) {
    binary += String.fromCharCode(bytes[i]);
  }
  return btoa(binary)
    .replace(/\+/g, '-')
    .replace(/\//g, '_')
    .replace(/=+$/, '');
}

function base64UrlToUint8Array(base64url: string): Uint8Array {
  const padded = base64url.replace(/-/g, '+').replace(/_/g, '/');
  const padding = (4 - (padded.length % 4)) % 4;
  const b64 = padded + '='.repeat(padding);
  const binary = atob(b64);
  const bytes = new Uint8Array(binary.length);
  for (let i = 0; i < binary.length; i++) {
    bytes[i] = binary.charCodeAt(i);
  }
  return bytes;
}

function arrayBufferToBase64Url(buffer: ArrayBuffer): string {
  return uint8ArrayToBase64Url(new Uint8Array(buffer));
}

export async function generateRoomKey(): Promise<string> {
  const bytes = await ExpoCrypto.getRandomBytesAsync(32);
  return arrayBufferToBase64Url(bytes.buffer);
}

export async function deriveKeyFromCode(code: string): Promise<string> {
  const hash = await ExpoCrypto.digestStringAsync(
    ExpoCrypto.CryptoDigestAlgorithm.SHA256,
    `manonym-e2e-${code}`
  );
  const bytes = new Uint8Array(32);
  for (let i = 0; i < 32; i++) {
    bytes[i] = parseInt(hash.substring(i * 2, i * 2 + 2), 16);
  }
  return uint8ArrayToBase64Url(bytes);
}

export async function storeRoomKey(roomId: string, key: string): Promise<void> {
  await AsyncStorage.setItem(`${KEY_PREFIX}${roomId}`, key);
}

export async function getRoomKey(roomId: string): Promise<string | null> {
  return AsyncStorage.getItem(`${KEY_PREFIX}${roomId}`);
}

function hasSubtleCrypto(): boolean {
  return typeof globalThis.crypto?.subtle !== 'undefined';
}

export async function encryptMessage(plaintext: string, keyBase64: string): Promise<string> {
  if (!plaintext || !keyBase64) return plaintext;

  try {
    const keyBytes = base64UrlToUint8Array(keyBase64);

    if (hasSubtleCrypto()) {
      const cryptoKey = await globalThis.crypto.subtle.importKey(
        'raw',
        keyBytes,
        'AES-GCM',
        false,
        ['encrypt']
      );
      const iv = globalThis.crypto.getRandomValues(new Uint8Array(12));
      const encoded = new TextEncoder().encode(plaintext);
      const encrypted = await globalThis.crypto.subtle.encrypt(
        { name: 'AES-GCM', iv },
        cryptoKey,
        encoded
      );
      return `ENC:${uint8ArrayToBase64Url(iv)}:${uint8ArrayToBase64Url(new Uint8Array(encrypted))}`;
    }

    const iv = await ExpoCrypto.getRandomBytesAsync(12);
    const encoded = new TextEncoder().encode(plaintext);
    const encrypted = gcm(keyBytes, new Uint8Array(iv)).encrypt(encoded);
    return `ENC:${uint8ArrayToBase64Url(new Uint8Array(iv))}:${uint8ArrayToBase64Url(encrypted)}`;
  } catch {
    return plaintext;
  }
}

export async function decryptMessage(ciphertext: string, keyBase64: string): Promise<string> {
  if (!ciphertext || !ciphertext.startsWith('ENC:')) return ciphertext;
  if (!keyBase64) return '\u{1F512}';

  try {
    const parts = ciphertext.split(':');
    if (parts.length !== 3) return ciphertext;

    const iv = base64UrlToUint8Array(parts[1]);
    const data = base64UrlToUint8Array(parts[2]);
    const keyBytes = base64UrlToUint8Array(keyBase64);

    if (hasSubtleCrypto()) {
      const cryptoKey = await globalThis.crypto.subtle.importKey(
        'raw',
        keyBytes,
        'AES-GCM',
        false,
        ['decrypt']
      );
      const decrypted = await globalThis.crypto.subtle.decrypt(
        { name: 'AES-GCM', iv },
        cryptoKey,
        data
      );
      return new TextDecoder().decode(decrypted);
    }

    const decrypted = gcm(keyBytes, iv).decrypt(data);
    return new TextDecoder().decode(decrypted);
  } catch {
    return '\u{1F512}';
  }
}

export function isEncrypted(content: string | null): boolean {
  return content != null && content.startsWith('ENC:');
}

export async function decryptMessages(
  messages: { content: string | null; reply_to?: { content: string | null } | null }[],
  roomId: string
): Promise<void> {
  const key = await getRoomKey(roomId);
  if (!key) return;

  await Promise.all(
    messages.map(async (msg) => {
      if (msg.content && isEncrypted(msg.content)) {
        msg.content = await decryptMessage(msg.content, key);
      }
      if (msg.reply_to?.content && isEncrypted(msg.reply_to.content)) {
        msg.reply_to.content = await decryptMessage(msg.reply_to.content, key);
      }
    })
  );
}

export function buildShareUrl(baseUrl: string, key: string): string {
  return `${baseUrl}#k=${key}`;
}

export function extractKeyFromHash(hash: string): string | null {
  if (!hash) return null;
  const cleaned = hash.startsWith('#') ? hash.substring(1) : hash;
  const params = new URLSearchParams(cleaned);
  return params.get('k') || null;
}

export function extractKeyFromUrl(url: string): string | null {
  const hashIndex = url.indexOf('#');
  if (hashIndex === -1) return null;
  return extractKeyFromHash(url.substring(hashIndex));
}

export function extractRoomCodeFromUrl(url: string): string | null {
  try {
    const withoutHash = url.split('#')[0];
    const match = withoutHash.match(/\/join\/([A-Za-z0-9]+)/);
    return match ? match[1].toUpperCase() : null;
  } catch {
    return null;
  }
}
