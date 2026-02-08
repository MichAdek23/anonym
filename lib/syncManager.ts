import { LocalStorageService } from './localStorageService';
import { MediaCacheService } from './mediaCacheService';
import { MessageQueue } from './messageQueue';
import { OfflineService } from './offlineService';
import { SessionManager } from './sessionManager';
import { DatabaseService } from './database';

export class SyncManager {
  private static initialized = false;
  private static syncInterval: NodeJS.Timeout | null = null;
  private static backgroundSyncInterval: NodeJS.Timeout | null = null;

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

    this.backgroundSyncInterval = setInterval(
      () => {
        if (OfflineService.getIsOnline()) {
          this.syncActiveRooms();
        }
      },
      30 * 1000
    );

    this.initialized = true;
  }

  static async syncAll() {
    try {
      await Promise.all([
        MessageQueue.syncPendingMessages(),
        this.syncActiveRooms()
      ]);
    } catch (error) {
      console.error('Error during sync:', error);
    }
  }

  static async syncActiveRooms() {
    try {
      const activeRooms = await SessionManager.getActiveRooms();

      if (activeRooms.length === 0) {
        return;
      }

      console.log(`Syncing ${activeRooms.length} active rooms in background...`);

      await Promise.all(
        activeRooms.map(roomId => DatabaseService.syncRoomInBackground(roomId))
      );
    } catch (error) {
      console.error('Error syncing active rooms:', error);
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
    if (this.backgroundSyncInterval) {
      clearInterval(this.backgroundSyncInterval);
      this.backgroundSyncInterval = null;
    }
    this.initialized = false;
  }
}
