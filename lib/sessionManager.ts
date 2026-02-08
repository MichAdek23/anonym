import AsyncStorage from '@react-native-async-storage/async-storage';
import * as Crypto from 'expo-crypto';

const SESSION_KEY = 'anonymous_session_id';
const DEVICE_KEY = 'device_id';
const LAST_ROOM_KEY = 'last_visited_room';
const ACTIVE_ROOMS_KEY = 'active_rooms';

export class SessionManager {
  private static sessionId: string | null = null;
  private static deviceId: string | null = null;

  static async getSessionId(): Promise<string> {
    if (this.sessionId) {
      return this.sessionId;
    }

    let sessionId = await AsyncStorage.getItem(SESSION_KEY);

    if (!sessionId) {
      sessionId = await this.generateSessionId();
      await AsyncStorage.setItem(SESSION_KEY, sessionId);
    }

    this.sessionId = sessionId;
    return sessionId;
  }

  static async getDeviceId(): Promise<string> {
    if (this.deviceId) {
      return this.deviceId;
    }

    let deviceId = await AsyncStorage.getItem(DEVICE_KEY);

    if (!deviceId) {
      deviceId = await this.generateSessionId();
      await AsyncStorage.setItem(DEVICE_KEY, deviceId);
    }

    this.deviceId = deviceId;
    return deviceId;
  }

  private static async generateSessionId(): Promise<string> {
    const randomBytes = await Crypto.getRandomBytesAsync(32);
    return Array.from(randomBytes)
      .map(b => b.toString(16).padStart(2, '0'))
      .join('');
  }

  static async clearSession(): Promise<void> {
    this.sessionId = null;
    await AsyncStorage.removeItem(SESSION_KEY);
  }

  static async saveLastVisitedRoom(roomId: string, roomCode: string): Promise<void> {
    const roomData = JSON.stringify({ roomId, roomCode, timestamp: Date.now() });
    await AsyncStorage.setItem(LAST_ROOM_KEY, roomData);
  }

  static async getLastVisitedRoom(): Promise<{ roomId: string; roomCode: string; timestamp: number } | null> {
    const roomData = await AsyncStorage.getItem(LAST_ROOM_KEY);
    if (!roomData) return null;
    try {
      return JSON.parse(roomData);
    } catch {
      return null;
    }
  }

  static async clearLastVisitedRoom(): Promise<void> {
    await AsyncStorage.removeItem(LAST_ROOM_KEY);
  }

  static async addActiveRoom(roomId: string): Promise<void> {
    try {
      const activeRooms = await this.getActiveRooms();
      if (!activeRooms.includes(roomId)) {
        activeRooms.push(roomId);
        await AsyncStorage.setItem(ACTIVE_ROOMS_KEY, JSON.stringify(activeRooms));
      }
    } catch (error) {
      console.error('Error adding active room:', error);
    }
  }

  static async getActiveRooms(): Promise<string[]> {
    try {
      const data = await AsyncStorage.getItem(ACTIVE_ROOMS_KEY);
      return data ? JSON.parse(data) : [];
    } catch (error) {
      console.error('Error getting active rooms:', error);
      return [];
    }
  }

  static async removeActiveRoom(roomId: string): Promise<void> {
    try {
      const activeRooms = await this.getActiveRooms();
      const filtered = activeRooms.filter(id => id !== roomId);
      await AsyncStorage.setItem(ACTIVE_ROOMS_KEY, JSON.stringify(filtered));
    } catch (error) {
      console.error('Error removing active room:', error);
    }
  }

  static async clearActiveRooms(): Promise<void> {
    await AsyncStorage.removeItem(ACTIVE_ROOMS_KEY);
  }
}
