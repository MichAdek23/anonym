import { useEffect, useState } from 'react';
import {
  View,
  Text,
  StyleSheet,
  ActivityIndicator,
  TouchableOpacity,
  Image,
  Platform,
} from 'react-native';
import { useLocalSearchParams, useRouter } from 'expo-router';
import { SafeAreaView } from 'react-native-safe-area-context';
import { DatabaseService } from '@/lib/database';
import { SessionManager } from '@/lib/sessionManager';
import { DmLink } from '@/types/database';
import { deriveKeyFromCode, storeRoomKey } from '@/lib/encryption';
import { MessageSquare, Home, Clock, Shield } from 'lucide-react-native';
import Animated, { FadeInDown, FadeIn } from 'react-native-reanimated';

type PageStatus = 'loading' | 'ready' | 'expired' | 'invalid' | 'own_link' | 'starting';

export default function DmLandingPage() {
  const { code } = useLocalSearchParams<{ code: string }>();
  const router = useRouter();
  const [status, setStatus] = useState<PageStatus>('loading');
  const [dmLink, setDmLink] = useState<DmLink | null>(null);

  useEffect(() => {
    if (!code) return;
    loadDmLink();
  }, [code]);

  const loadDmLink = async () => {
    const link = await DatabaseService.getDmLinkByCode(code!);
    if (!link) {
      setStatus('invalid');
      return;
    }

    const sessionId = await SessionManager.getSessionId();
    if (link.creator_session_id === sessionId) {
      setStatus('own_link');
      setDmLink(link);
      return;
    }

    setDmLink(link);
    setStatus('ready');
  };

  const handleStartChat = async () => {
    if (!dmLink) return;
    setStatus('starting');

    const room = await DatabaseService.getOrCreateDmRoom(dmLink.id);
    if (room) {
      const derivedKey = await deriveKeyFromCode(dmLink.link_code);
      await storeRoomKey(room.id, derivedKey);
      router.replace(`/chat/${room.room_code}`);
    } else {
      setStatus('invalid');
    }
  };

  const handleGoToInbox = () => {
    router.replace('/(tabs)');
  };

  if (status === 'loading') {
    return (
      <SafeAreaView style={styles.container}>
        <View style={styles.centered}>
          <ActivityIndicator size="large" color="#4CAF50" />
          <Text style={styles.loadingText}>Loading...</Text>
        </View>
      </SafeAreaView>
    );
  }

  if (status === 'starting') {
    return (
      <SafeAreaView style={styles.container}>
        <View style={styles.centered}>
          <ActivityIndicator size="large" color="#4CAF50" />
          <Text style={styles.loadingText}>Creating your private chat...</Text>
        </View>
      </SafeAreaView>
    );
  }

  if (status === 'invalid' || status === 'expired') {
    return (
      <SafeAreaView style={styles.container}>
        <View style={styles.centered}>
          <Image
            source={require('@/assets/m.png')}
            style={styles.logoFaded}
            resizeMode="contain"
          />
          <Text style={styles.errorTitle}>
            {status === 'expired' ? 'Link Expired' : 'Link Not Found'}
          </Text>
          <Text style={styles.errorText}>
            {status === 'expired'
              ? 'This DM link has expired and is no longer accepting messages.'
              : "This DM link doesn't exist or is no longer active."}
          </Text>
          <TouchableOpacity
            style={styles.homeButton}
            onPress={() => router.replace('/')}
            activeOpacity={0.8}>
            <Home size={18} color="#fff" />
            <Text style={styles.homeButtonText}>Back to Home</Text>
          </TouchableOpacity>
        </View>
      </SafeAreaView>
    );
  }

  if (status === 'own_link') {
    return (
      <SafeAreaView style={styles.container}>
        <View style={styles.centered}>
          <Animated.View entering={FadeIn.duration(400)} style={styles.ownLinkCard}>
            <MessageSquare size={32} color="#4CAF50" />
            <Text style={styles.ownLinkTitle}>This is your DM link</Text>
            <Text style={styles.ownLinkText}>
              Share this link with others so they can message you anonymously.
            </Text>
            <TouchableOpacity
              style={styles.primaryButton}
              onPress={handleGoToInbox}
              activeOpacity={0.8}>
              <Text style={styles.primaryButtonText}>Go to Inbox</Text>
            </TouchableOpacity>
          </Animated.View>
        </View>
      </SafeAreaView>
    );
  }

  return (
    <SafeAreaView style={styles.container}>
      <View style={styles.centered}>
        <Animated.View entering={FadeInDown.duration(500).delay(100)} style={styles.card}>
          <View style={styles.cardHeader}>
            <View style={styles.avatarCircle}>
              <MessageSquare size={28} color="#4CAF50" />
            </View>
            {dmLink?.display_name ? (
              <Text style={styles.displayName}>{dmLink.display_name}</Text>
            ) : (
              <Text style={styles.displayName}>Anonymous</Text>
            )}
            <Text style={styles.cardSubtitle}>wants to hear from you</Text>
          </View>

          <View style={styles.infoRow}>
            <Shield size={16} color="#888" />
            <Text style={styles.infoText}>Your identity stays completely anonymous</Text>
          </View>

          <View style={styles.infoRow}>
            <Clock size={16} color="#888" />
            <Text style={styles.infoText}>
              Messages disappear after {dmLink?.expiration_hours}h
            </Text>
          </View>

          <TouchableOpacity
            style={styles.startButton}
            onPress={handleStartChat}
            activeOpacity={0.8}>
            <MessageSquare size={20} color="#fff" />
            <Text style={styles.startButtonText}>Start Anonymous Chat</Text>
          </TouchableOpacity>
        </Animated.View>

        <Animated.View entering={FadeInDown.duration(400).delay(300)}>
          <Text style={styles.footerText}>
            Powered by Manonym
          </Text>
        </Animated.View>
      </View>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: '#0a0a0a',
  },
  centered: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    padding: 24,
  },
  loadingText: {
    color: '#888',
    fontSize: 16,
    marginTop: 16,
  },
  logoFaded: {
    width: 56,
    height: 56,
    opacity: 0.15,
    marginBottom: 24,
  },
  errorTitle: {
    fontSize: 24,
    fontWeight: '700',
    color: '#fff',
    marginBottom: 12,
    textAlign: 'center',
  },
  errorText: {
    fontSize: 16,
    color: '#888',
    textAlign: 'center',
    lineHeight: 24,
    marginBottom: 32,
    maxWidth: 320,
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
  card: {
    backgroundColor: '#1a1a1a',
    borderRadius: 20,
    padding: 32,
    width: '100%',
    maxWidth: 400,
    borderWidth: 1,
    borderColor: '#2a2a2a',
  },
  cardHeader: {
    alignItems: 'center',
    marginBottom: 28,
  },
  avatarCircle: {
    width: 64,
    height: 64,
    borderRadius: 32,
    backgroundColor: 'rgba(76, 175, 80, 0.12)',
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: 16,
  },
  displayName: {
    fontSize: 22,
    fontWeight: '700',
    color: '#fff',
    marginBottom: 4,
  },
  cardSubtitle: {
    fontSize: 15,
    color: '#888',
  },
  infoRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
    marginBottom: 14,
    paddingHorizontal: 4,
  },
  infoText: {
    fontSize: 14,
    color: '#888',
    flex: 1,
  },
  startButton: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 10,
    backgroundColor: '#4CAF50',
    paddingVertical: 16,
    borderRadius: 12,
    marginTop: 12,
  },
  startButtonText: {
    fontSize: 16,
    fontWeight: '700',
    color: '#fff',
  },
  ownLinkCard: {
    backgroundColor: '#1a1a1a',
    borderRadius: 20,
    padding: 32,
    alignItems: 'center',
    maxWidth: 400,
    width: '100%',
    borderWidth: 1,
    borderColor: '#2a2a2a',
  },
  ownLinkTitle: {
    fontSize: 20,
    fontWeight: '700',
    color: '#fff',
    marginTop: 16,
    marginBottom: 8,
  },
  ownLinkText: {
    fontSize: 15,
    color: '#888',
    textAlign: 'center',
    lineHeight: 22,
    marginBottom: 24,
  },
  primaryButton: {
    backgroundColor: '#4CAF50',
    paddingHorizontal: 32,
    paddingVertical: 14,
    borderRadius: 12,
  },
  primaryButtonText: {
    fontSize: 16,
    fontWeight: '600',
    color: '#fff',
  },
  footerText: {
    color: '#444',
    fontSize: 13,
    marginTop: 24,
  },
});
