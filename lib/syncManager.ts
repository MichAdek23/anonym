import { LocalStorageService } from './localStorageService';
import { MediaCacheService } from './mediaCacheService';
import { MessageQueue } from './messageQueue';
import { OfflineService } from './offlineService';

export class SyncManager {
  private static initialized = false;
  private static syncInterval: NodeJS.Timeout | null = null;

  static initialize() {
    if (this.initialized) return;

    OfflineService.subscribe((online) => {
      if (online) {
        console.log('App is online, syncing...');
        this.syncAll();
      }
    });

    this.syncInterval = setInterval(
      () => {
        this.cleanupExpired();
      },
      5 * 60 * 1000
    );

    this.initialized = true;
  }

  static async syncAll() {
    try {
      await Promise.all([MessageQueue.syncPendingMessages()]);
    } catch (error) {
      console.error('Error during sync:', error);
    }
  }

  static async cleanupExpired() {
    try {
      console.log('Cleaning up expired data...');
      await Promise.all([
        LocalStorageService.clearExpiredMessages(),
        MediaCacheService.clearExpiredCache(),
      ]);
    } catch (error) {
      console.error('Error during cleanup:', error);
    }
  }

  static destroy() {
    if (this.syncInterval) {
      clearInterval(this.syncInterval);
      this.syncInterval = null;
    }
    this.initialized = false;
  }
}
