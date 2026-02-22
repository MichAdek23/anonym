import { useEffect } from 'react';
import { Platform } from 'react-native';
import * as ScreenCapture from 'expo-screen-capture';
import { SubscriptionService } from '@/lib/subscriptionService';

export function useScreenshotProtection() {
  useEffect(() => {
    if (Platform.OS === 'web') return;

    const manage = async () => {
      try {
        const hasPremium = await SubscriptionService.hasActiveSubscription();
        if (hasPremium) {
          await ScreenCapture.allowScreenCaptureAsync();
        } else {
          await ScreenCapture.preventScreenCaptureAsync();
        }
      } catch {
        // not available on this device
      }
    };

    manage();

    return () => {
      if (Platform.OS !== 'web') {
        ScreenCapture.allowScreenCaptureAsync().catch(() => {});
      }
    };
  }, []);
}
