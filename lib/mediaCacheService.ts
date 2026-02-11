import * as FileSystem from 'expo-file-system/legacy';
import AsyncStorage from '@react-native-async-storage/async-storage';
import * as Crypto from 'expo-crypto';
import { Platform } from 'react-native';

const CACHE_INDEX_KEY = 'media_cache_index';

function getCacheDir(): string {
  if (Platform.OS === 'web') return '';
  return FileSystem.cacheDirectory ? `${FileSystem.cacheDirectory}media/` : '';
}

interface CacheEntry {
  url: string;
  localPath: string;
  expiresAt: string;
  type: 'image' | 'video';
}

export class MediaCacheService {
  static async initialize() {
    if (Platform.OS === 'web') return;
    const cacheDir = getCacheDir();
    if (!cacheDir) return;
    try {
      const dirInfo = await FileSystem.getInfoAsync(cacheDir);
      if (!dirInfo.exists) {
        await FileSystem.makeDirectoryAsync(cacheDir, { intermediates: true });
      }
    } catch (error) {
      console.error('Error initializing media cache:', error);
    }
  }

  static async cacheMedia(
    url: string,
    type: 'image' | 'video',
    expiresAt: Date
  ): Promise<string> {
    if (Platform.OS === 'web') return url;
    try {
      await this.initialize();

      const cached = await this.getCachedMedia(url);
      if (cached) return cached;

      const cacheDir = getCacheDir();
      if (!cacheDir) return url;

      const extension = type === 'image' ? 'jpg' : 'mp4';
      const hash = await Crypto.digestStringAsync(
        Crypto.CryptoDigestAlgorithm.SHA256,
        url
      );
      const filename = `${hash}.${extension}`;
      const localPath = `${cacheDir}${filename}`;

      const downloadResult = await FileSystem.downloadAsync(url, localPath);

      if (downloadResult.status === 200) {
        await this.addToIndex({
          url,
          localPath,
          expiresAt: expiresAt.toISOString(),
          type,
        });
        return localPath;
      }

      return url;
    } catch (error) {
      console.error('Error caching media:', error);
      return url;
    }
  }

  static async getCachedMedia(url: string): Promise<string | null> {
    if (Platform.OS === 'web') return null;
    try {
      const index = await this.getIndex();
      const entry = index.find((e) => e.url === url);

      if (!entry) return null;

      if (new Date(entry.expiresAt) < new Date()) {
        await this.removeFromCache(url);
        return null;
      }

      const fileInfo = await FileSystem.getInfoAsync(entry.localPath);
      if (!fileInfo.exists) {
        await this.removeFromCache(url);
        return null;
      }

      return entry.localPath;
    } catch (error) {
      console.error('Error getting cached media:', error);
      return null;
    }
  }

  static async getMediaUrl(url: string | null): Promise<string | null> {
    if (!url) return null;

    const cached = await this.getCachedMedia(url);
    return cached || url;
  }

  private static async getIndex(): Promise<CacheEntry[]> {
    try {
      const data = await AsyncStorage.getItem(CACHE_INDEX_KEY);
      return data ? JSON.parse(data) : [];
    } catch (error) {
      console.error('Error getting cache index:', error);
      return [];
    }
  }

  private static async saveIndex(index: CacheEntry[]): Promise<void> {
    try {
      await AsyncStorage.setItem(CACHE_INDEX_KEY, JSON.stringify(index));
    } catch (error) {
      console.error('Error saving cache index:', error);
    }
  }

  private static async addToIndex(entry: CacheEntry): Promise<void> {
    const index = await this.getIndex();
    index.push(entry);
    await this.saveIndex(index);
  }

  private static async removeFromCache(url: string): Promise<void> {
    try {
      const index = await this.getIndex();
      const entry = index.find((e) => e.url === url);

      if (entry) {
        try {
          await FileSystem.deleteAsync(entry.localPath, { idempotent: true });
        } catch (error) {
          console.error('Error deleting cached file:', error);
        }

        const newIndex = index.filter((e) => e.url !== url);
        await this.saveIndex(newIndex);
      }
    } catch (error) {
      console.error('Error removing from cache:', error);
    }
  }

  static async clearExpiredCache(): Promise<void> {
    if (Platform.OS === 'web') return;
    try {
      const index = await this.getIndex();
      const now = new Date();
      const expired = index.filter((entry) => new Date(entry.expiresAt) < now);

      for (const entry of expired) {
        await this.removeFromCache(entry.url);
      }
    } catch (error) {
      console.error('Error clearing expired cache:', error);
    }
  }

  static async clearAllCache(): Promise<void> {
    if (Platform.OS === 'web') return;
    try {
      const cacheDir = getCacheDir();
      if (!cacheDir) return;
      await FileSystem.deleteAsync(cacheDir, { idempotent: true });
      await AsyncStorage.removeItem(CACHE_INDEX_KEY);
      await this.initialize();
    } catch (error) {
      console.error('Error clearing all cache:', error);
    }
  }
}
