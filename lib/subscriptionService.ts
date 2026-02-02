import AsyncStorage from '@react-native-async-storage/async-storage';
import { supabase } from './supabase';
import { SessionManager } from './sessionManager';

const SUBSCRIPTION_CACHE_KEY = 'subscription_status';

export class SubscriptionService {
  private static cachedStatus: boolean | null = null;

  static async hasActiveSubscription(): Promise<boolean> {
    if (this.cachedStatus !== null) {
      return this.cachedStatus;
    }

    const cached = await AsyncStorage.getItem(SUBSCRIPTION_CACHE_KEY);
    if (cached === 'true') {
      this.cachedStatus = true;
      return true;
    }

    const deviceId = await SessionManager.getDeviceId();

    const { data, error } = await supabase
      .from('subscriptions')
      .select('is_active')
      .eq('device_id', deviceId)
      .eq('is_active', true)
      .maybeSingle();

    const isActive = !error && data !== null;
    this.cachedStatus = isActive;

    if (isActive) {
      await AsyncStorage.setItem(SUBSCRIPTION_CACHE_KEY, 'true');
    }

    return isActive;
  }

  static async activateSubscription(paymentReference: string): Promise<boolean> {
    const deviceId = await SessionManager.getDeviceId();

    const { error } = await supabase.from('subscriptions').insert({
      device_id: deviceId,
      is_active: true,
      payment_reference: paymentReference,
    } as any);

    if (error) {
      console.error('Error activating subscription:', error);
      return false;
    }

    this.cachedStatus = true;
    await AsyncStorage.setItem(SUBSCRIPTION_CACHE_KEY, 'true');
    return true;
  }

  static async clearCache(): Promise<void> {
    this.cachedStatus = null;
    await AsyncStorage.removeItem(SUBSCRIPTION_CACHE_KEY);
  }
}
