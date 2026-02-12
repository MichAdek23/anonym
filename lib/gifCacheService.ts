import * as FileSystem from 'expo-file-system';
import AsyncStorage from '@react-native-async-storage/async-storage';

const GIF_CACHE_DIR = `${FileSystem.documentDirectory}gif_cache/`;
const CACHE_INDEX_KEY = 'gif_cache_index';

interface CachedGif {
  id: string;
  url: string;
  localPath: string;
  type: 'gif' | 'sticker';
  timestamp: number;
}

class GifCacheService {
  private cacheIndex: Map<string, CachedGif> = new Map();
  private initialized = false;

  async initialize() {
    if (this.initialized) return;

    try {
      const dirInfo = await FileSystem.getInfoAsync(GIF_CACHE_DIR);
      if (!dirInfo.exists) {
        await FileSystem.makeDirectoryAsync(GIF_CACHE_DIR, {
          intermediates: true,
        });
      }

      const indexData = await AsyncStorage.getItem(CACHE_INDEX_KEY);
      if (indexData) {
        const index: CachedGif[] = JSON.parse(indexData);
        index.forEach((item) => this.cacheIndex.set(item.id, item));
      }

      this.initialized = true;
    } catch (error) {
      console.error('Error initializing GIF cache:', error);
    }
  }

  private async saveIndex() {
    try {
      const indexArray = Array.from(this.cacheIndex.values());
      await AsyncStorage.setItem(CACHE_INDEX_KEY, JSON.stringify(indexArray));
    } catch (error) {
      console.error('Error saving cache index:', error);
    }
  }

  async cacheGif(
    id: string,
    url: string,
    type: 'gif' | 'sticker' = 'gif'
  ): Promise<string> {
    await this.initialize();

    const cached = this.cacheIndex.get(id);
    if (cached) {
      const fileInfo = await FileSystem.getInfoAsync(cached.localPath);
      if (fileInfo.exists) {
        return cached.localPath;
      }
    }

    try {
      const fileExtension = url.includes('.gif') ? '.gif' : '.webp';
      const localPath = `${GIF_CACHE_DIR}${id}${fileExtension}`;

      const downloadResult = await FileSystem.downloadAsync(url, localPath);

      if (downloadResult.status === 200) {
        const cachedItem: CachedGif = {
          id,
          url,
          localPath,
          type,
          timestamp: Date.now(),
        };

        this.cacheIndex.set(id, cachedItem);
        await this.saveIndex();

        return localPath;
      } else {
        console.error('Failed to download GIF:', downloadResult.status);
        return url;
      }
    } catch (error) {
      console.error('Error caching GIF:', error);
      return url;
    }
  }

  async getCachedGif(id: string): Promise<string | null> {
    await this.initialize();

    const cached = this.cacheIndex.get(id);
    if (!cached) return null;

    const fileInfo = await FileSystem.getInfoAsync(cached.localPath);
    if (fileInfo.exists) {
      return cached.localPath;
    }

    this.cacheIndex.delete(id);
    await this.saveIndex();
    return null;
  }

  async getAllCachedGifs(): Promise<CachedGif[]> {
    await this.initialize();
    return Array.from(this.cacheIndex.values()).sort(
      (a, b) => b.timestamp - a.timestamp
    );
  }

  async clearCache() {
    await this.initialize();

    try {
      const dirInfo = await FileSystem.getInfoAsync(GIF_CACHE_DIR);
      if (dirInfo.exists) {
        await FileSystem.deleteAsync(GIF_CACHE_DIR, { idempotent: true });
        await FileSystem.makeDirectoryAsync(GIF_CACHE_DIR, {
          intermediates: true,
        });
      }

      this.cacheIndex.clear();
      await AsyncStorage.removeItem(CACHE_INDEX_KEY);
    } catch (error) {
      console.error('Error clearing GIF cache:', error);
    }
  }

  async getCacheSize(): Promise<number> {
    await this.initialize();
    let totalSize = 0;

    for (const cached of this.cacheIndex.values()) {
      try {
        const fileInfo = await FileSystem.getInfoAsync(cached.localPath);
        if (fileInfo.exists && 'size' in fileInfo) {
          totalSize += fileInfo.size;
        }
      } catch (error) {
        console.error('Error getting file size:', error);
      }
    }

    return totalSize;
  }

  async removeOldestCached(count: number = 10) {
    await this.initialize();

    const sorted = Array.from(this.cacheIndex.values()).sort(
      (a, b) => a.timestamp - b.timestamp
    );

    const toRemove = sorted.slice(0, count);

    for (const item of toRemove) {
      try {
        await FileSystem.deleteAsync(item.localPath, { idempotent: true });
        this.cacheIndex.delete(item.id);
      } catch (error) {
        console.error('Error removing cached GIF:', error);
      }
    }

    await this.saveIndex();
  }
}

export const gifCacheService = new GifCacheService();
