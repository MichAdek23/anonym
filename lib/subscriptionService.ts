import AsyncStorage from '@react-native-async-storage/async-storage';
import { ProductKeyService } from './productKeyService';
import { SessionManager } from './sessionManager';
import { supabase } from './supabase';

const SUBSCRIPTION_CACHE_KEY = 'subscription_status';

export class SubscriptionService {
  private static cachedStatus: boolean | null = null;

  static async hasActiveSubscription(): Promise<boolean> {
    if (this.cachedStatus !== null) {
      return this.cachedStatus;
    }

    const hasKey = await ProductKeyService.hasActiveKey();
    if (hasKey) {
      this.cachedStatus = true;
      return true;
    }

    const legacyCached = await AsyncStorage.getItem(SUBSCRIPTION_CACHE_KEY);
    if (legacyCached === 'true') {
      this.cachedStatus = true;
      return true;
    }

    const sessionId = await SessionManager.getSessionId();
    const { data, error } = await supabase
      .from('premium_subscriptions')
      .select('status, verified_at')
      .eq('session_id', sessionId)
      .eq('status', 'success')
      .not('verified_at', 'is', null)
      .maybeSingle();

    const isActive = !error && data !== null;
    this.cachedStatus = isActive;

    if (isActive) {
      await AsyncStorage.setItem(SUBSCRIPTION_CACHE_KEY, 'true');
    }

    return isActive;
  }

  static async initializePayment(email?: string): Promise<string | null> {
    const sessionId = await SessionManager.getSessionId();
    const paymentReference = `ANON_${Date.now()}_${Math.random().toString(36).substring(7)}`;

    const { error } = await supabase.from('premium_subscriptions').insert({
      session_id: sessionId,
      payment_reference: paymentReference,
      amount: 500000,
      status: 'pending',
      payment_email: email || null,
    });

    if (error) {
      console.error('Error initializing payment:', error);
      return null;
    }

    return paymentReference;
  }

  static async verifyPaymentStatus(
    paymentReference: string,
    maxRetries: number = 3
  ): Promise<boolean> {
    for (let attempt = 0; attempt < maxRetries; attempt++) {
      const { data, error } = await supabase
        .from('premium_subscriptions')
        .select('status, verified_at')
        .eq('payment_reference', paymentReference)
        .maybeSingle();

      if (!error && data?.status === 'success' && data?.verified_at) {
        const activateResult =
          await ProductKeyService.activateByPaymentReference(paymentReference);

        if (activateResult.success) {
          this.cachedStatus = true;
          return true;
        }

        this.cachedStatus = true;
        await AsyncStorage.setItem(SUBSCRIPTION_CACHE_KEY, 'true');
        return true;
      }

      if (attempt < maxRetries - 1) {
        await new Promise((resolve) => setTimeout(resolve, 2000));
      }
    }

    return false;
  }

  static async activateSubscription(paymentReference: string): Promise<boolean> {
    const { error } = await supabase
      .from('premium_subscriptions')
      .update({
        status: 'success',
        verified_at: new Date().toISOString(),
      })
      .eq('payment_reference', paymentReference);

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
    await ProductKeyService.clearCache();
  }
}
