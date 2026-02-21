import { useEffect, useState } from 'react';
import { View, Platform } from 'react-native';
import { Stack } from 'expo-router';
import { StatusBar } from 'expo-status-bar';
import { GestureHandlerRootView } from 'react-native-gesture-handler';
import * as ScreenCapture from 'expo-screen-capture';

import { useFrameworkReady } from '@/hooks/useFrameworkReady';
import { MediaCacheService } from '@/lib/mediaCacheService';
import { SyncManager } from '@/lib/syncManager';
import { PermissionsService } from '@/lib/permissionsService';
import { SplashScreen } from '@/components/SplashScreen';
import { ErrorBoundary } from '@/components/ErrorBoundary';

export default function RootLayout() {
  useFrameworkReady();
  const [showSplash, setShowSplash] = useState(true);

  useEffect(() => {
    MediaCacheService.initialize();
    SyncManager.initialize();
    PermissionsService.requestAllPermissions();

    const preventScreenCapture = async () => {
      if (Platform.OS !== 'web') {
        try {
          await ScreenCapture.preventScreenCaptureAsync();
        } catch {
          // optional feature
        }
      }
    };

    preventScreenCapture();
  }, []);

  const handleSplashFinish = () => {
    setShowSplash(false);
  };

  return (
    <ErrorBoundary>
      <GestureHandlerRootView style={{ flex: 1 }}>
        <View style={{ flex: 1, backgroundColor: '#0a0a0a' }}>
          <Stack screenOptions={{ headerShown: false }}>
            <Stack.Screen name="(tabs)" />
            <Stack.Screen name="open" />
            <Stack.Screen name="payment" />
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
    </ErrorBoundary>
  );
}
