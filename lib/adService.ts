import AsyncStorage from '@react-native-async-storage/async-storage';
import { supabase } from './supabase';
import { SessionManager } from './sessionManager';
import { SubscriptionService } from './subscriptionService';

const AD_INTERVAL_MS = 10 * 60 * 1000;
const MESSAGES_BEFORE_AD = 200;
const LAST_AD_TIME_KEY = 'last_ad_time';

export class AdService {
  private static messageCount: number = 0;
  private static lastAdTime: number = Date.now();

  static async shouldShowAd(roomId: string): Promise<boolean> {
    const hasSubscription = await SubscriptionService.hasActiveSubscription();
    if (hasSubscription) {
      return false;
    }

    const timeSinceLastAd = Date.now() - this.lastAdTime;
    const shouldShowByTime = timeSinceLastAd >= AD_INTERVAL_MS;
    const shouldShowByMessages = this.messageCount >= MESSAGES_BEFORE_AD;

    return shouldShowByTime || shouldShowByMessages;
  }

  static incrementMessageCount(): void {
    this.messageCount++;
  }

  static async onAdShown(roomId: string): Promise<void> {
    this.lastAdTime = Date.now();
    this.messageCount = 0;
    await AsyncStorage.setItem(LAST_AD_TIME_KEY, this.lastAdTime.toString());

    const sessionId = await SessionManager.getSessionId();

    const { data: existing } = await supabase
      .from('ad_tracking')
      .select('*')
      .eq('session_id', sessionId)
      .eq('room_id', roomId)
      .maybeSingle() as any;

    if (existing) {
      await (supabase
        .from('ad_tracking') as any)
        .update({
          last_ad_shown_at: new Date().toISOString(),
          messages_read_count: 0,
        })
        .eq('id', existing.id);
    } else {
      await supabase.from('ad_tracking').insert({
        session_id: sessionId,
        room_id: roomId,
        messages_read_count: 0,
        last_ad_shown_at: new Date().toISOString(),
      } as any);
    }
  }

  static async initialize(): Promise<void> {
    const lastAdTimeStr = await AsyncStorage.getItem(LAST_AD_TIME_KEY);
    if (lastAdTimeStr) {
      this.lastAdTime = parseInt(lastAdTimeStr, 10);
    }
  }

  static getMessageCount(): number {
    return this.messageCount;
  }

  static getTimeSinceLastAd(): number {
    return Date.now() - this.lastAdTime;
  }

  static getTimeUntilNextAd(): number {
    const timeSince = this.getTimeSinceLastAd();
    return Math.max(0, AD_INTERVAL_MS - timeSince);
  }
}
