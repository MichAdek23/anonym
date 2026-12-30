import * as ExpoCrypto from 'expo-crypto';
import { xchacha20poly1305 } from '@noble/ciphers/chacha.js';
import { hkdf } from '@noble/hashes/hkdf.js';
import { pbkdf2 } from '@noble/hashes/pbkdf2.js';
import { sha256 } from '@noble/hashes/sha2.js';
import { bytesToHex, utf8ToBytes } from '@noble/hashes/utils.js';

/**
 * All of Manonym's encryption. The room code is the only secret: this device turns it into
 * a room id, which the server sees, and a key, which it never does.
 */

/** 32 characters without 0/O and 1/I, which are easy to mix up when read aloud. */
const ALPHABET = '23456789ABCDEFGHJKLMNPQRSTUVWXYZ';
export const CODE_LENGTH = 10;
const NONCE_LENGTH = 24;
const PADDING = 64;

export const randomBytes = (length: number): Uint8Array =>
  ExpoCrypto.getRandomBytes(length);
export const randomId = () => bytesToHex(randomBytes(16));

export function generateCode(): string {
  return Array.from(
    randomBytes(CODE_LENGTH),
    (byte) => ALPHABET[byte & 31],
  ).join('');
}

export function normalizeCode(input: string): string {
  return input.toUpperCase().replace(/[^A-Z0-9]/g, '');
}

export function isCode(code: string): boolean {
  return (
    code.length === CODE_LENGTH &&
    [...code].every((char) => ALPHABET.includes(char))
  );
}

export function formatCode(code: string): string {
  return code.length > 5 ? `${code.slice(0, 5)}-${code.slice(5)}` : code;
}

/** Accepts a code typed any way, or a whole invitation link. */
export function readCode(input: string): string | null {
  const trimmed = input.trim();
  const fromLink = trimmed.match(
    /(?:#|\/join\/|\/dm\/)([A-Za-z0-9-]+)\/?$/,
  )?.[1];
  const code = normalizeCode(fromLink ?? trimmed);
  return isCode(code) ? code : null;
}

/** Slow on purpose, so guessing codes against stolen data is expensive. */
export function deriveFromCode(code: string, purpose: 'room' | 'link') {
  const master = pbkdf2(sha256, code, `manonym/v2/${purpose}`, {
    c: 2000,
    dkLen: 32,
  });
  return {
    id: bytesToHex(hkdf(sha256, master, undefined, utf8ToBytes('id'), 16)),
    key: toBase64Url(hkdf(sha256, master, undefined, utf8ToBytes('key'), 32)),
  };
}

export function deriveConversationKey(linkKey: string, roomId: string): string {
  return toBase64Url(
    hkdf(
      sha256,
      fromBase64Url(linkKey),
      utf8ToBytes(roomId),
      utf8ToBytes('conversation'),
      32,
    ),
  );
}

/** Proves membership of one room or link. Each scope gets its own, so they can't be connected. */
export function deriveToken(deviceSecret: string, scope: string): string {
  return bytesToHex(sha256(utf8ToBytes(`${deviceSecret}:${scope}`)));
}

/** The public id the server shows others for a token. */
export function senderIdFor(token: string): string {
  return bytesToHex(sha256(utf8ToBytes(token))).slice(0, 32);
}

/** `context` is authenticated: the server can't move content to another message or sender. */
export function sealBytes(
  data: Uint8Array,
  key: string,
  context: string,
): Uint8Array {
  const nonce = randomBytes(NONCE_LENGTH);
  const sealed = xchacha20poly1305(
    fromBase64Url(key),
    nonce,
    utf8ToBytes(context),
  ).encrypt(data);
  const out = new Uint8Array(NONCE_LENGTH + sealed.length);
  out.set(nonce);
  out.set(sealed, NONCE_LENGTH);
  return out;
}

export function openBytes(
  data: Uint8Array,
  key: string,
  context: string,
): Uint8Array {
  const nonce = data.subarray(0, NONCE_LENGTH);
  return xchacha20poly1305(
    fromBase64Url(key),
    nonce,
    utf8ToBytes(context),
  ).decrypt(data.subarray(NONCE_LENGTH));
}

export function sealJson(value: unknown, key: string, context: string): string {
  const bytes = utf8ToBytes(JSON.stringify(value));
  // Padded with spaces, which JSON ignores, so the size doesn't give away short replies.
  const padded = new Uint8Array(
    Math.ceil(bytes.length / PADDING) * PADDING,
  ).fill(32);
  padded.set(bytes);
  return toBase64Url(sealBytes(padded, key, context));
}

/** Returns null when the content was tampered with or belongs to another key. */
export function openJson<T>(
  sealed: string,
  key: string,
  context: string,
): T | null {
  try {
    const bytes = openBytes(fromBase64Url(sealed), key, context);
    return JSON.parse(new TextDecoder().decode(bytes)) as T;
  } catch {
    return null;
  }
}

function toBase64Url(bytes: Uint8Array): string {
  let binary = '';
  for (let i = 0; i < bytes.length; i++)
    binary += String.fromCharCode(bytes[i]);
  return btoa(binary)
    .replace(/\+/g, '-')
    .replace(/\//g, '_')
    .replace(/=+$/, '');
}

function fromBase64Url(text: string): Uint8Array {
  const base64 = text.replace(/-/g, '+').replace(/_/g, '/');
  const binary = atob(base64 + '='.repeat((4 - (base64.length % 4)) % 4));
  const bytes = new Uint8Array(binary.length);
  for (let i = 0; i < binary.length; i++) bytes[i] = binary.charCodeAt(i);
  return bytes;
}
