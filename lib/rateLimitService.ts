import AsyncStorage from '@react-native-async-storage/async-storage';

interface RateLimitConfig {
  maxAttempts: number;
  windowMs: number;
}

interface RateLimitEntry {
  count: number;
  resetAt: number;
}

export class RateLimitService {
  private static readonly STORAGE_PREFIX = 'rate_limit_';

  static async checkRateLimit(
    key: string,
    config: RateLimitConfig
  ): Promise<{ allowed: boolean; resetAt?: number }> {
    const storageKey = `${this.STORAGE_PREFIX}${key}`;
    const now = Date.now();

    try {
      const storedData = await AsyncStorage.getItem(storageKey);
      let entry: RateLimitEntry;

      if (storedData) {
        entry = JSON.parse(storedData);

        if (now > entry.resetAt) {
          entry = {
            count: 1,
            resetAt: now + config.windowMs,
          };
        } else if (entry.count >= config.maxAttempts) {
          return {
            allowed: false,
            resetAt: entry.resetAt,
          };
        } else {
          entry.count += 1;
        }
      } else {
        entry = {
          count: 1,
          resetAt: now + config.windowMs,
        };
      }

      await AsyncStorage.setItem(storageKey, JSON.stringify(entry));

      return { allowed: true };
    } catch (error) {
      console.error('Rate limit check error:', error);
      return { allowed: true };
    }
  }

  static async clearRateLimit(key: string): Promise<void> {
    const storageKey = `${this.STORAGE_PREFIX}${key}`;
    try {
      await AsyncStorage.removeItem(storageKey);
    } catch (error) {
      console.error('Error clearing rate limit:', error);
    }
  }

  static getRemainingTime(resetAt: number): string {
    const now = Date.now();
    const remaining = Math.max(0, resetAt - now);
    const seconds = Math.ceil(remaining / 1000);

    if (seconds < 60) {
      return `${seconds} second${seconds !== 1 ? 's' : ''}`;
    }

    const minutes = Math.ceil(seconds / 60);
    return `${minutes} minute${minutes !== 1 ? 's' : ''}`;
  }
}
