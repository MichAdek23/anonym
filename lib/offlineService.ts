import NetInfo from '@react-native-community/netinfo';
import { useState, useEffect } from 'react';

class OfflineStatus {
  private isOnline: boolean = true;
  private listeners: Set<(online: boolean) => void> = new Set();

  constructor() {
    this.initialize();
  }

  private initialize() {
    NetInfo.addEventListener((state) => {
      const online = state.isConnected ?? true;
      if (this.isOnline !== online) {
        this.isOnline = online;
        this.notifyListeners();
      }
    });
  }

  public getIsOnline(): boolean {
    return this.isOnline;
  }

  public subscribe(listener: (online: boolean) => void) {
    this.listeners.add(listener);
    return () => {
      this.listeners.delete(listener);
    };
  }

  private notifyListeners() {
    this.listeners.forEach((listener) => listener(this.isOnline));
  }
}

export const offlineStatus = new OfflineStatus();

export function useOnlineStatus() {
  const [isOnline, setIsOnline] = useState(offlineStatus.getIsOnline());

  useEffect(() => {
    return offlineStatus.subscribe(setIsOnline);
  }, []);

  return isOnline;
}
