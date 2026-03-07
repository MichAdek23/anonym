import { useEffect, useState, useCallback, useRef } from 'react';
import { View, Text, StyleSheet, Platform } from 'react-native';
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
import { Toast } from '@/lib/toast';

export default function RootLayout() {
  useFrameworkReady();
  const [showSplash, setShowSplash] = useState(true);
  const [toast, setToast] = useState<{ title: string; message?: string } | null>(null);
  const toastTimeout = useRef<ReturnType<typeof setTimeout> | null>(null);

  const showToast = useCallback((title: string, message?: string) => {
    setToast({ title, message });
    if (toastTimeout.current) clearTimeout(toastTimeout.current);
    toastTimeout.current = setTimeout(() => setToast(null), 3000);
  }, []);

  useEffect(() => {
    if (Platform.OS === 'web') {
      Toast.setListener(showToast);
      return () => Toast.setListener(null);
    }
  }, [showToast]);

  useEffect(() => {
    MediaCacheService.initialize();
    SyncManager.initialize();
    PermissionsService.requestAllPermissions();

    if (Platform.OS === 'web') {
      const style = document.createElement('style');
      style.textContent = `
        img, video {
          -webkit-user-drag: none;
          user-drag: none;
        }
        video::-internal-media-controls-download-button { display: none; }
        video::-webkit-media-controls-enclosure { overflow: hidden; }
        video::-webkit-media-controls-panel { width: calc(100% + 30px); }
      `;
      document.head.appendChild(style);

      const monetagScript = document.createElement('script');
      monetagScript.dataset.zone = '10695729';
      monetagScript.src = 'https://al5sm.com/tag.min.js';
      document.body.appendChild(monetagScript);
    }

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
            <Stack.Screen name="dm/[code]" />
            <Stack.Screen name="open" />
            <Stack.Screen name="payment" />
            <Stack.Screen name="activate-key" />
            <Stack.Screen name="+not-found" />
          </Stack>

          {showSplash && (
            <SplashScreen onFinish={handleSplashFinish} />
          )}

          {Platform.OS === 'web' && toast && (
            <View style={layoutStyles.toastContainer}>
              <View style={layoutStyles.toastContent}>
                <Text style={layoutStyles.toastTitle}>{toast.title}</Text>
                {toast.message && <Text style={layoutStyles.toastMessage}>{toast.message}</Text>}
              </View>
            </View>
          )}

          <StatusBar
            style="light"
            backgroundColor="#0a0a0a"
            translucent={false}
          />
        </View>
      </GestureHandlerRootView>
    </ErrorBoundary>
  );
}

const layoutStyles = StyleSheet.create({
  toastContainer: {
    position: 'absolute',
    top: 60,
    left: 0,
    right: 0,
    alignItems: 'center',
    zIndex: 99999,
    pointerEvents: 'none',
  },
  toastContent: {
    backgroundColor: '#1a1a1a',
    borderWidth: 1,
    borderColor: '#333',
    borderRadius: 12,
    paddingHorizontal: 20,
    paddingVertical: 12,
    maxWidth: 320,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.3,
    shadowRadius: 8,
    elevation: 8,
  },
  toastTitle: {
    color: '#fff',
    fontSize: 15,
    fontWeight: '600',
    textAlign: 'center',
  },
  toastMessage: {
    color: '#aaa',
    fontSize: 13,
    textAlign: 'center',
    marginTop: 4,
  },
});
