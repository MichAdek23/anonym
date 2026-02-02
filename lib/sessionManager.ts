import AsyncStorage from '@react-native-async-storage/async-storage';
import * as Crypto from 'expo-crypto';

const SESSION_KEY = 'anonymous_session_id';
const DEVICE_KEY = 'device_id';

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
}
