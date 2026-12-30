import { Directory, File, Paths } from 'expo-file-system';
import { StorageAccessFramework } from 'expo-file-system/legacy';
import * as ImageManipulator from 'expo-image-manipulator';
import * as ImagePicker from 'expo-image-picker';
import { Platform } from 'react-native';
import { randomId } from './crypto';
import { imageType } from './imageType';
import { readJson, writeJson } from './storage';

/** The person's own stickers. They stay on this device until one is sent. */

const isWeb = Platform.OS === 'web';
const FOLDER_KEY = 'whatsapp_sticker_folder';
const MAX_BYTES = 5 * 1024 * 1024;

export interface StickerItem {
  id: string;
  uri: string;
}

const folder = () => new Directory(Paths.document, 'stickers');

/** Browsers keep the pictures in IndexedDB, which has room for them. */
function browserStore<T>(
  mode: IDBTransactionMode,
  action: (store: IDBObjectStore) => IDBRequest<T>,
): Promise<T> {
  return new Promise((resolve, reject) => {
    const opening = indexedDB.open('stickers', 1);
    opening.onupgradeneeded = () =>
      opening.result.createObjectStore('stickers');
    opening.onerror = () => reject(opening.error);
    opening.onsuccess = () => {
      const request = action(
        opening.result.transaction('stickers', mode).objectStore('stickers'),
      );
      request.onsuccess = () => resolve(request.result);
      request.onerror = () => reject(request.error);
    };
  });
}

const objectUrls = new Map<string, string>();

export async function getMyStickers(): Promise<StickerItem[]> {
  if (isWeb) {
    const [ids, blobs] = await Promise.all([
      browserStore('readonly', (store) => store.getAllKeys()),
      browserStore('readonly', (store) => store.getAll()),
    ]);
    return ids
      .map((key, i) => {
        const id = String(key);
        const uri = objectUrls.get(id) ?? URL.createObjectURL(blobs[i] as Blob);
        objectUrls.set(id, uri);
        return { id, uri };
      })
      .reverse();
  }
  if (!folder().exists) return [];
  return folder()
    .list()
    .filter((entry): entry is File => entry instanceof File)
    .map((file) => ({ id: file.name, uri: file.uri }))
    .sort((a, b) => b.id.localeCompare(a.id));
}

async function readBytes(uri: string): Promise<Uint8Array> {
  if (!isWeb) return new File(uri).bytes();
  return new Uint8Array(await (await fetch(uri)).arrayBuffer());
}

/** Turns a photo into a sticker-sized PNG, which keeps a see-through background. */
async function shrink(uri: string): Promise<string> {
  const { width, height } = await ImageManipulator.manipulateAsync(uri, []);
  const scale = Math.min(1, 512 / Math.max(width, height));
  const result = await ImageManipulator.manipulateAsync(
    uri,
    scale < 1 ? [{ resize: { width: Math.round(width * scale) } }] : [],
    { format: ImageManipulator.SaveFormat.PNG },
  );
  return result.uri;
}

export async function addSticker(uri: string): Promise<void> {
  let bytes = await readBytes(uri);
  let type = imageType(bytes);
  // GIFs and WebP stickers may be animated, so those are kept exactly as they are.
  if (type !== 'image/gif' && type !== 'image/webp') {
    bytes = await readBytes(await shrink(uri));
    type = 'image/png';
  }
  if (bytes.length > MAX_BYTES) throw new Error('Sticker is too large');

  const name = `${Date.now()}-${randomId().slice(0, 8)}.${type.split('/')[1]}`;
  if (isWeb) {
    const blob = new Blob([bytes as BlobPart], { type });
    await browserStore('readwrite', (store) => store.put(blob, name));
    return;
  }
  folder().create({ intermediates: true, idempotent: true });
  new File(folder(), name).write(bytes);
}

export async function addStickersFromPhotos(): Promise<boolean> {
  const result = await ImagePicker.launchImageLibraryAsync({
    mediaTypes: ['images'],
    allowsMultipleSelection: true,
    selectionLimit: 20,
    quality: 1,
  });
  if (result.canceled) return false;
  for (const asset of result.assets) await addSticker(asset.uri);
  return true;
}

export async function removeSticker(item: StickerItem): Promise<void> {
  if (isWeb) await browserStore('readwrite', (store) => store.delete(item.id));
  else new File(item.uri).delete();
}

export async function removeAllStickers(): Promise<void> {
  if (isWeb) await browserStore('readwrite', (store) => store.clear());
  else if (folder().exists) folder().delete();
}

/* ---------- WhatsApp (Android only: iPhones keep apps' files apart) ---------- */

export const canUseWhatsApp = Platform.OS === 'android';

/** Where the folder chooser starts. People can still move to another folder. */
const WHATSAPP_PATH = encodeURIComponent(
  'primary:Android/media/com.whatsapp/WhatsApp/Media/WhatsApp Stickers',
);
const WHATSAPP_START = `content://com.android.externalstorage.documents/tree/${WHATSAPP_PATH}/document/${WHATSAPP_PATH}`;

/** Asks for the folder with Android's own chooser. Returns null when the person backs out. */
export async function connectWhatsApp(): Promise<StickerItem[] | null> {
  const permission =
    await StorageAccessFramework.requestDirectoryPermissionsAsync(
      WHATSAPP_START,
    );
  if (!permission.granted) return null;
  const stickers = await listStickers(permission.directoryUri);
  if (stickers.length > 0) await writeJson(FOLDER_KEY, permission.directoryUri);
  return stickers;
}

/** Null until a folder has been connected. */
export async function getWhatsAppStickers(): Promise<StickerItem[] | null> {
  const directory = canUseWhatsApp
    ? await readJson<string | null>(FOLDER_KEY, null)
    : null;
  if (!directory) return null;
  try {
    return await listStickers(directory);
  } catch {
    // Access was withdrawn or the folder is gone.
    await writeJson(FOLDER_KEY, null);
    return null;
  }
}

async function listStickers(directory: string): Promise<StickerItem[]> {
  const files = await StorageAccessFramework.readDirectoryAsync(directory);
  return files
    .filter((uri) => /\.webp$/i.test(decodeURIComponent(uri)))
    .map((uri) => ({ id: uri, uri }))
    .sort((a, b) => b.id.localeCompare(a.id)); // names carry the date
}
