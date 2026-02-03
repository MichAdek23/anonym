import { useEffect } from 'react';
import { Stack } from 'expo-router';
import { StatusBar } from 'expo-status-bar';
import { useFrameworkReady } from '@/hooks/useFrameworkReady';
import { Platform } from 'react-native';
import { MediaCacheService } from '@/lib/mediaCacheService';
import { SyncManager } from '@/lib/syncManager';

export default function RootLayout() {
  useFrameworkReady();

  useEffect(() => {
    MediaCacheService.initialize();
    SyncManager.initialize();

    if (Platform.OS !== 'web') {
      const initAdMob = async () => {
        try {
          const { initializeAdMob } = await import('@/lib/admob');
          await initializeAdMob();
        } catch (error) {
          console.log('AdMob initialization failed:', error);
        }
      };
      initAdMob();
    }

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
        <Stack.Screen
          name="ad-modal"
          options={{
            presentation: 'modal',
            animation: 'fade'
          }}
        />
        <Stack.Screen name="payment" />
        <Stack.Screen name="+not-found" />
      </Stack>
      <StatusBar style="light" />
    </>
  );
}
