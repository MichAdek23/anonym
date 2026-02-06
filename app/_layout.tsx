import { useEffect, useState } from 'react';
import { Stack } from 'expo-router';
import { StatusBar } from 'expo-status-bar';
import { useFrameworkReady } from '@/hooks/useFrameworkReady';
import { Platform } from 'react-native';
import { MediaCacheService } from '@/lib/mediaCacheService';
import { SyncManager } from '@/lib/syncManager';
import { SplashScreen } from '@/components/SplashScreen';

export default function RootLayout() {
  useFrameworkReady();
  const [showSplash, setShowSplash] = useState(true);

  useEffect(() => {
    MediaCacheService.initialize();
    SyncManager.initialize();

    if (Platform.OS === 'android') {
      const preventScreenCapture = async () => {
        try {
          const { ScreenCaptureModule } = await import('@/lib/screenCapture');
          ScreenCaptureModule?.preventScreenCapture?.();
        } catch (error) {
          console.log('Screen capture prevention not available on web');
        }
      };
      preventScreenCapture();
    }
  }, []);

  return (
    <>
      <Stack screenOptions={{ headerShown: false }}>
        <Stack.Screen name="(tabs)" />
        <Stack.Screen name="chat/[id]" />
        <Stack.Screen name="payment" />
        <Stack.Screen name="+not-found" />
      </Stack>
      {showSplash && <SplashScreen onFinish={() => setShowSplash(false)} />}
      <StatusBar style="light" />
    </>
  );
}
