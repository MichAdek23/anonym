import { useEffect, useState } from 'react';
import { View, Platform } from 'react-native';
import { Stack } from 'expo-router';
import { StatusBar } from 'expo-status-bar';
import * as ExpoSplash from 'expo-splash-screen';
import { GestureHandlerRootView } from 'react-native-gesture-handler';

import { useFrameworkReady } from '@/hooks/useFrameworkReady';
import { MediaCacheService } from '@/lib/mediaCacheService';
import { SyncManager } from '@/lib/syncManager';
import { SplashScreen } from '@/components/SplashScreen';

// 🔒 VERY IMPORTANT: lock native splash immediately
ExpoSplash.preventAutoHideAsync();

export default function RootLayout() {
  useFrameworkReady();
  const [showSplash, setShowSplash] = useState(true);

  useEffect(() => {
    MediaCacheService.initialize();
    SyncManager.initialize();

    const preventScreenCapture = async () => {
      try {
        const { ScreenCaptureModule } = await import('@/lib/screenCapture');
        ScreenCaptureModule?.preventScreenCapture?.();
      } catch {
        // optional feature
      }
    };

    preventScreenCapture();
  }, []);

  const handleSplashFinish = async () => {
    // hide native splash FIRST
    await ExpoSplash.hideAsync();
    setShowSplash(false);
  };

  return (
    <GestureHandlerRootView style={{ flex: 1 }}>
      <View style={{ flex: 1, backgroundColor: '#0a0a0a' }}>
        <Stack screenOptions={{ headerShown: false }}>
          <Stack.Screen name="(tabs)" />
          <Stack.Screen name="chat/[id]" />
          <Stack.Screen name="payment" />
          <Stack.Screen name="legal/privacy" />
          <Stack.Screen name="legal/refund" />
          <Stack.Screen name="legal/terms" />
          <Stack.Screen name="+not-found" />
        </Stack>

        {showSplash && (
          <SplashScreen onFinish={handleSplashFinish} />
        )}

        <StatusBar
          style="light"
          hidden={Platform.OS === 'android'}
          translucent={Platform.OS === 'android'}
        />
      </View>
    </GestureHandlerRootView>
  );
}
