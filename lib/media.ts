import { Directory, File, Paths } from 'expo-file-system';
import * as ImageManipulator from 'expo-image-manipulator';
import * as ImagePicker from 'expo-image-picker';
import { Platform } from 'react-native';
import { EncryptedFile, Media, MediaKind } from '@/types/chat';
import { api, ApiError, apiBytes } from './api';
import { openBytes, sealBytes } from './crypto';
import { imageType } from './imageType';
import {
  decodeVoice,
  encodeVoice,
  VOICE_MIME,
  wavDuration,
  wavPeaks,
} from './voice/codec';

const MAX_IMAGE_SIZE = 1600;
const IMAGE_QUALITY = 0.75;
const CHUNK = 1024 * 1024;
const MAX_FILE_MB = 25;
const isWeb = Platform.OS === 'web';

export const MAX_MEDIA_SELECTION = 10;

export interface MediaSelection {
  uri: string;
  type: MediaKind;
  sticker?: boolean;
  width?: number;
  height?: number;
  duration?: number;
  peaks?: string;
}

/** What it takes to reach and read one room's files. */
export interface RoomAccess {
  id: string;
  key: string;
  token: string;
}

/** Opens the operating system's own picker. Needs no library permission. */
export async function pickFromSystem(): Promise<MediaSelection[]> {
  const result = await ImagePicker.launchImageLibraryAsync({
    mediaTypes: ['images', 'videos'],
    allowsMultipleSelection: true,
    orderedSelection: true,
    selectionLimit: MAX_MEDIA_SELECTION,
    quality: 1,
  });
  if (result.canceled) return [];
  return result.assets.slice(0, MAX_MEDIA_SELECTION).map((asset) => ({
    uri: asset.uri,
    type: asset.type === 'video' ? 'video' : 'image',
    width: asset.width || undefined,
    height: asset.height || undefined,
  }));
}

/** Re-encoding also strips the location and camera details phones store in photos. */
async function prepareImage(uri: string) {
  const { width, height } = await ImageManipulator.manipulateAsync(uri, []);
  const scale = Math.min(1, MAX_IMAGE_SIZE / Math.max(width, height));
  return ImageManipulator.manipulateAsync(
    uri,
    scale < 1 ? [{ resize: { width: Math.round(width * scale) } }] : [],
    { compress: IMAGE_QUALITY, format: ImageManipulator.SaveFormat.JPEG },
  );
}

async function readFile(
  uri: string,
): Promise<{ bytes: Uint8Array; mime: string }> {
  if (isWeb) {
    const blob = await (await fetch(uri)).blob();
    return { bytes: new Uint8Array(await blob.arrayBuffer()), mime: blob.type };
  }
  const file = new File(uri);
  return { bytes: await file.bytes(), mime: file.type || '' };
}

function videoMime(uri: string, reported: string): string {
  if (reported.startsWith('video/')) return reported;
  return /\.mov(\?|$)/i.test(uri) ? 'video/quicktime' : 'video/mp4';
}

const chunkContext = (
  roomId: string,
  fileId: string,
  n: number,
  total: number,
) => `file:${roomId}:${fileId}:${n}/${total}`;

/** Lets the screen redraw between chunks: encryption runs on the same thread. */
const breathe = () => new Promise((resolve) => setTimeout(resolve, 0));

async function withRetries<T>(attempt: () => Promise<T>): Promise<T> {
  for (let tries = 0; ; tries++) {
    try {
      return await attempt();
    } catch (error) {
      if (tries >= 3 || !(error instanceof ApiError) || !error.isTemporary)
        throw error;
      await new Promise((resolve) => setTimeout(resolve, 800 * 2 ** tries));
    }
  }
}

export async function uploadMedia(
  room: RoomAccess,
  item: MediaSelection,
  onProgress: (progress: number) => void,
): Promise<Media> {
  let source = await readFile(item.uri);
  let image: { uri: string; width: number; height: number } | null = null;
  let mime = videoMime(item.uri, source.mime);
  if (item.type === 'audio') {
    source = { bytes: await encodeVoice(source.bytes), mime: VOICE_MIME };
    mime = VOICE_MIME;
  }
  if (item.type === 'image') {
    const type = imageType(source.bytes);
    // Stickers and GIFs go out untouched: re-encoding would stop them moving.
    if (type && (item.sticker || type === 'image/gif')) {
      mime = type;
    } else {
      image = await prepareImage(item.uri);
      source = await readFile(image.uri);
      mime = 'image/jpeg';
    }
  }
  const { bytes } = source;
  if (bytes.length > MAX_FILE_MB * 1024 * 1024) {
    throw new ApiError(
      413,
      'too_large',
      `Files can be up to ${MAX_FILE_MB} MB.`,
    );
  }

  const chunks = Math.max(1, Math.ceil(bytes.length / CHUNK));
  const overhead = 40; // nonce and authentication tag
  const { id } = await withRetries(() =>
    api<{ id: string }>(`/rooms/${room.id}/files`, {
      method: 'POST',
      token: room.token,
      body: { size: bytes.length + chunks * overhead, chunks },
    }),
  );

  for (let n = 0; n < chunks; n++) {
    await breathe();
    const sealed = sealBytes(
      bytes.subarray(n * CHUNK, (n + 1) * CHUNK),
      room.key,
      chunkContext(room.id, id, n, chunks),
    );
    await withRetries(() =>
      api(`/rooms/${room.id}/files/${id}/${n}`, {
        method: 'PUT',
        token: room.token,
        bytes: sealed,
        timeout: 90_000,
      }),
    );
    onProgress((n + 1) / chunks);
  }

  return {
    kind: item.type,
    sticker: item.sticker,
    duration: item.duration,
    peaks: item.peaks,
    width: image?.width ?? item.width,
    height: image?.height ?? item.height,
    file: { id, chunks, mime, size: bytes.length },
    localUri:
      item.type === 'audio'
        ? keepWithRoom(room.id, id, item.uri)
        : (image?.uri ?? item.uri),
  };
}

/* ---------- Voice notes ---------- */

/** A finished voice note that has not been sent. */
export interface VoiceDraft {
  uri: string;
  duration: number;
  peaks: string;
}

export async function readVoiceFile(uri: string): Promise<VoiceDraft> {
  const { bytes } = await readFile(uri);
  return { uri, duration: wavDuration(bytes), peaks: wavPeaks(bytes) };
}

const RECORDING = /^voice-.*\.wav$/;

/** Puts a sent recording with the room's other files, so that it goes when they go. */
function keepWithRoom(roomId: string, fileId: string, uri: string): string {
  if (isWeb) return uri;
  const recording = new File(uri);
  if (!RECORDING.test(recording.name)) return uri;
  roomDirectory(roomId).create({ intermediates: true, idempotent: true });
  recording.move(new File(roomDirectory(roomId), `${fileId}.wav`));
  return recording.uri;
}

/** Removes recordings that were never sent because the app was closed. */
export function clearRecordings(): void {
  if (isWeb) return;
  for (const entry of new Directory(Paths.cache).list())
    if (entry instanceof File && RECORDING.test(entry.name)) entry.delete();
}

/* ---------- Opening media ---------- */

const EXTENSIONS: Record<string, string> = {
  'image/jpeg': 'jpg',
  'image/png': 'png',
  'image/webp': 'webp',
  'image/gif': 'gif',
  'video/quicktime': 'mov',
  'video/webm': 'webm',
  'video/mp4': 'mp4',
  [VOICE_MIME]: 'wav',
};

const roomDirectory = (roomId: string) =>
  new Directory(Paths.cache, 'media', roomId);

/** Decrypted copies: object URLs on the web, cache files on phones. */
const opened = new Map<string, Promise<string>>();

async function download(
  room: RoomAccess,
  file: EncryptedFile,
): Promise<string> {
  const extension = EXTENSIONS[file.mime] ?? 'bin';
  const target = isWeb
    ? null
    : new File(roomDirectory(room.id), `${file.id}.${extension}`);
  if (target?.exists) return target.uri;

  const parts: Uint8Array[] = [];
  for (let n = 0; n < file.chunks; n++) {
    const sealed = await withRetries(() =>
      apiBytes(`/rooms/${room.id}/files/${file.id}/${n}`, {
        token: room.token,
        timeout: 90_000,
      }),
    );
    await breathe();
    parts.push(
      openBytes(
        sealed,
        room.key,
        chunkContext(room.id, file.id, n, file.chunks),
      ),
    );
  }

  let whole = new Uint8Array(parts.reduce((sum, part) => sum + part.length, 0));
  let offset = 0;
  for (const part of parts) {
    whole.set(part, offset);
    offset += part.length;
  }
  if (file.mime === VOICE_MIME)
    whole = (await decodeVoice(whole)) as Uint8Array<ArrayBuffer>;

  if (!target) {
    // Only known media types, so a crafted file can't be opened as a web page.
    const type =
      file.mime === VOICE_MIME
        ? 'audio/wav'
        : EXTENSIONS[file.mime]
          ? file.mime
          : 'application/octet-stream';
    return URL.createObjectURL(new Blob([whole], { type }));
  }
  roomDirectory(room.id).create({ intermediates: true, idempotent: true });
  target.write(whole);
  return target.uri;
}

const openedKey = (roomId: string, fileId: string) => `${roomId}/${fileId}`;

/** Resolves to something an image or video component can show. */
export function openMedia(room: RoomAccess, media: Media): Promise<string> {
  if (media.localUri) return Promise.resolve(media.localUri);
  if (!media.file) return Promise.reject(new Error('Nothing to open'));

  const key = openedKey(room.id, media.file.id);
  let result = opened.get(key);
  if (!result) {
    result = download(room, media.file);
    opened.set(key, result);
    result.catch(() => opened.delete(key));
  }
  return result;
}

export async function deleteRoomMedia(roomId: string): Promise<void> {
  for (const [key, uri] of opened) {
    if (!key.startsWith(`${roomId}/`)) continue;
    opened.delete(key);
    if (isWeb) uri.then((url) => URL.revokeObjectURL(url)).catch(() => {});
  }
  if (isWeb) return;
  try {
    const directory = roomDirectory(roomId);
    if (directory.exists) directory.delete();
  } catch (error) {
    console.warn('Could not delete media:', error);
  }
}
