import { useEffect } from 'react';
import { Platform } from 'react-native';
import * as ScreenCapture from 'expo-screen-capture';

/**
 * Screenshots and screen recording are blocked in the whole app, always. Browsers offer
 * websites no way to do this.
 */
export function useScreenshotProtection() {
  useEffect(() => {
    if (Platform.OS === 'web') return;
    const report = (error: Error) =>
      console.warn('Screen protection unavailable:', error.message);
    ScreenCapture.preventScreenCaptureAsync().catch(report);
    if (Platform.OS === 'ios')
      ScreenCapture.enableAppSwitcherProtectionAsync(1).catch(report);
  }, []);
}
