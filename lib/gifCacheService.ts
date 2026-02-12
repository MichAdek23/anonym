import { documentDirectory, Directory, File } from 'expo-file-system';
import AsyncStorage from '@react-native-async-storage/async-storage';

const GIF_CACHE_DIR_PATH = 'gif_cache/';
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
  private cacheDir: Directory | null = null;

  async initialize() {
    if (this.initialized) return;

    try {
      if (documentDirectory) {
        this.cacheDir = new Directory(documentDirectory, GIF_CACHE_DIR_PATH);
        if (!(await this.cacheDir.exists())) {
          await this.cacheDir.create();
        }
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

    if (!this.cacheDir) {
      return url;
    }

    const cached = this.cacheIndex.get(id);
    if (cached) {
      const file = new File(this.cacheDir, `${id}${cached.localPath.includes('.gif') ? '.gif' : '.webp'}`);
      if (await file.exists()) {
        return file.uri;
      }
    }

    try {
      const fileExtension = url.includes('.gif') ? '.gif' : '.webp';
      const fileName = `${id}${fileExtension}`;
      const file = new File(this.cacheDir, fileName);

      const response = await fetch(url);
      if (!response.ok) {
        console.error('Failed to download GIF:', response.status);
        return url;
      }

      const blob = await response.blob();
      const arrayBuffer = await blob.arrayBuffer();
      await file.write(arrayBuffer);

      const cachedItem: CachedGif = {
        id,
        url,
        localPath: file.uri,
        type,
        timestamp: Date.now(),
      };

      this.cacheIndex.set(id, cachedItem);
      await this.saveIndex();

      return file.uri;
    } catch (error) {
      console.error('Error caching GIF:', error);
      return url;
    }
  }

  async getCachedGif(id: string): Promise<string | null> {
    await this.initialize();

    if (!this.cacheDir) return null;

    const cached = this.cacheIndex.get(id);
    if (!cached) return null;

    const fileExtension = cached.localPath.includes('.gif') ? '.gif' : '.webp';
    const file = new File(this.cacheDir, `${id}${fileExtension}`);

    if (await file.exists()) {
      return file.uri;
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
      if (this.cacheDir && await this.cacheDir.exists()) {
        await this.cacheDir.delete();
        await this.cacheDir.create();
      }

      this.cacheIndex.clear();
      await AsyncStorage.removeItem(CACHE_INDEX_KEY);
    } catch (error) {
      console.error('Error clearing GIF cache:', error);
    }
  }

  async getCacheSize(): Promise<number> {
    await this.initialize();

    if (!this.cacheDir) return 0;

    let totalSize = 0;

    for (const cached of this.cacheIndex.values()) {
      try {
        const fileExtension = cached.localPath.includes('.gif') ? '.gif' : '.webp';
        const file = new File(this.cacheDir, `${cached.id}${fileExtension}`);
        if (await file.exists()) {
          const size = await file.size();
          totalSize += size;
        }
      } catch (error) {
        console.error('Error getting file size:', error);
      }
    }

    return totalSize;
  }

  async removeOldestCached(count: number = 10) {
    await this.initialize();

    if (!this.cacheDir) return;

    const sorted = Array.from(this.cacheIndex.values()).sort(
      (a, b) => a.timestamp - b.timestamp
    );

    const toRemove = sorted.slice(0, count);

    for (const item of toRemove) {
      try {
        const fileExtension = item.localPath.includes('.gif') ? '.gif' : '.webp';
        const file = new File(this.cacheDir, `${item.id}${fileExtension}`);
        if (await file.exists()) {
          await file.delete();
        }
        this.cacheIndex.delete(item.id);
      } catch (error) {
        console.error('Error removing cached GIF:', error);
      }
    }

    await this.saveIndex();
  }
}

export const gifCacheService = new GifCacheService();
