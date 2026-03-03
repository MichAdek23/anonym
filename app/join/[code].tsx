import { useEffect, useState } from 'react';
import { View, Text, StyleSheet, ActivityIndicator, Platform, Linking, TouchableOpacity, Image } from 'react-native';
import { useLocalSearchParams, useRouter } from 'expo-router';
import { useScreenshotProtection } from '@/hooks/useScreenshotProtection';
import { supabase } from '@/lib/supabase';
import { parseUTCDate } from '@/lib/dateUtils';
import { Hop as Home } from 'lucide-react-native';
import { storeRoomKey, extractKeyFromHash, deriveKeyFromCode } from '@/lib/encryption';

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

      if (room.expires_at && parseUTCDate(room.expires_at) < new Date()) {
        setStatus('invalid');
        return;
      }

      if (room.room_type === 'dm') {
        setStatus('invalid');
        return;
      }

      setRoomData(room);
      setStatus('valid');

      if (Platform.OS === 'web' && typeof window !== 'undefined') {
        const hash = window.location.hash;
        const encKey = extractKeyFromHash(hash) || room.encryption_key || await deriveKeyFromCode(code.toUpperCase());
        await storeRoomKey(room.id, encKey);
      }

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

  useScreenshotProtection();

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
          <Image source={require('@/assets/m.png')} style={styles.logo} resizeMode="contain" />
          <Text style={styles.title}>Room Not Found</Text>
          <Text style={styles.text}>This room doesn't exist or has expired.</Text>
          <TouchableOpacity
            style={styles.homeButton}
            onPress={() => router.replace('/')}
            activeOpacity={0.8}
          >
            <Home size={18} color="#fff" />
            <Text style={styles.homeButtonText}>Back to Home</Text>
          </TouchableOpacity>
        </View>
      );
    }

    return (
      <View style={styles.container}>
        <ActivityIndicator size="large" color="#4CAF50" />
      </View>
    );
  }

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
          <Image source={require('@/assets/m.png')} style={styles.logo} resizeMode="contain" />
          <Text style={styles.title}>Room Not Found</Text>
          <Text style={styles.text}>This room doesn't exist or has expired.</Text>
          <TouchableOpacity
            style={styles.homeButton}
            onPress={() => router.replace('/')}
            activeOpacity={0.8}
          >
            <Home size={18} color="#fff" />
            <Text style={styles.homeButtonText}>Back to Home</Text>
          </TouchableOpacity>
        </>
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: '#0a0a0a',
    alignItems: 'center',
    justifyContent: 'center',
    padding: 20,
  },
  logo: {
    width: 56,
    height: 56,
    opacity: 0.15,
    marginBottom: 24,
  },
  title: {
    fontSize: 24,
    fontWeight: '700',
    color: '#fff',
    marginBottom: 12,
    textAlign: 'center',
  },
  text: {
    fontSize: 16,
    color: '#888',
    marginTop: 4,
    marginBottom: 32,
    textAlign: 'center',
    lineHeight: 24,
  },
  homeButton: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    backgroundColor: '#4CAF50',
    paddingHorizontal: 28,
    paddingVertical: 14,
    borderRadius: 50,
  },
  homeButtonText: {
    fontSize: 16,
    fontWeight: '600',
    color: '#fff',
  },
});
