import { useEffect, useState } from 'react';
import { View, Text, StyleSheet, ActivityIndicator, Platform, Linking } from 'react-native';
import { useLocalSearchParams, useRouter } from 'expo-router';
import * as ScreenCapture from 'expo-screen-capture';
import { supabase } from '@/lib/supabase';
import { SubscriptionService } from '@/lib/subscriptionService';

const APP_STORE_ID = 'YOUR_IOS_APP_ID';
const PLAY_STORE_ID = 'com.anonymouschat.app';
const APP_SCHEME = 'anonymchat';

export default function JoinRoom() {
  const { code } = useLocalSearchParams<{ code: string }>();
  const router = useRouter();
  const [status, setStatus] = useState<'checking' | 'valid' | 'invalid'>('checking');
  const [roomData, setRoomData] = useState<any>(null);

  useEffect(() => {
    if (!code) return;

    const handleDeepLink = async () => {
      // First verify the room exists
      const { data: room, error } = await supabase
        .from('chat_rooms')
        .select('*')
        .eq('room_code', code.toUpperCase())
        .maybeSingle();

      if (error || !room) {
        setStatus('invalid');
        return;
      }

      setRoomData(room);
      setStatus('valid');

      // On web, redirect to the chat page directly
      if (Platform.OS === 'web') {
        router.replace(`/chat/${code}`);
        return;
      }

      // On native, try to open the app
      const appUrl = `${APP_SCHEME}://chat/${code}`;

      try {
        const canOpen = await Linking.canOpenURL(appUrl);
        if (canOpen) {
          await Linking.openURL(appUrl);
        } else {
          // App not installed, redirect to store
          redirectToStore();
        }
      } catch {
        // If anything fails, redirect to store
        redirectToStore();
      }
    };

    handleDeepLink();
  }, [code]);

  useEffect(() => {
    const manageScreenshotProtection = async () => {
      if (Platform.OS !== 'web') {
        try {
          const hasPremium = await SubscriptionService.hasActiveSubscription();

          if (hasPremium) {
            await ScreenCapture.allowScreenCaptureAsync();
          } else {
            await ScreenCapture.preventScreenCaptureAsync();
          }
        } catch (error) {
          console.log('Screenshot protection not available on this device');
        }
      }
    };

    manageScreenshotProtection();

    return () => {
      if (Platform.OS !== 'web') {
        ScreenCapture.allowScreenCaptureAsync().catch(() => {});
      }
    };
  }, []);

  const redirectToStore = () => {
    if (Platform.OS === 'ios') {
      Linking.openURL(`https://apps.apple.com/app/id${APP_STORE_ID}`);
    } else if (Platform.OS === 'android') {
      Linking.openURL(`https://play.google.com/store/apps/details?id=${PLAY_STORE_ID}`);
    }
  };

  if (Platform.OS === 'web') {
    // On web, show a loading state while checking/redirecting
    if (status === 'checking') {
      return (
        <View style={styles.container}>
          <ActivityIndicator size="large" color="#4CAF50" />
          <Text style={styles.text}>Verifying room...</Text>
        </View>
      );
    }

    if (status === 'invalid') {
      return (
        <View style={styles.container}>
          <Text style={styles.title}>Room Not Found</Text>
          <Text style={styles.text}>This room doesn't exist or has expired.</Text>
        </View>
      );
    }

    // If valid, we're redirecting (this shouldn't be visible)
    return (
      <View style={styles.container}>
        <ActivityIndicator size="large" color="#4CAF50" />
      </View>
    );
  }

  // On native apps, show appropriate messages
  return (
    <View style={styles.container}>
      {status === 'checking' && (
        <>
          <ActivityIndicator size="large" color="#4CAF50" />
          <Text style={styles.text}>Opening app...</Text>
        </>
      )}
      {status === 'invalid' && (
        <>
          <Text style={styles.title}>Room Not Found</Text>
          <Text style={styles.text}>This room doesn't exist or has expired.</Text>
        </>
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: '#000',
    alignItems: 'center',
    justifyContent: 'center',
    padding: 20,
  },
  title: {
    fontSize: 24,
    fontWeight: '700',
    color: '#fff',
    marginBottom: 16,
    textAlign: 'center',
  },
  text: {
    fontSize: 16,
    color: '#888',
    marginTop: 16,
    textAlign: 'center',
  },
});
