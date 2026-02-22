import {
  View,
  Text,
  TextInput,
  TouchableOpacity,
  StyleSheet,
  KeyboardAvoidingView,
  Platform,
  ActivityIndicator,
  Alert,
  ScrollView,
  useWindowDimensions,
  Image,
} from 'react-native';
import { useState, useEffect, useCallback, useRef } from 'react';
import { useRouter, useFocusEffect } from 'expo-router';
import { SafeAreaView } from 'react-native-safe-area-context';
import { StatusBar } from 'expo-status-bar';
import * as ScreenCapture from 'expo-screen-capture';
import Animated, { FadeInDown } from 'react-native-reanimated';
import { DatabaseService } from '@/lib/database';
import { SessionManager } from '@/lib/sessionManager';
import { SubscriptionService } from '@/lib/subscriptionService';
import { LastViewedService } from '@/lib/lastViewedService';
import { supabase } from '@/lib/supabase';
import { Plus, LogIn, Clock, MessageCircle, Users } from 'lucide-react-native';
import { RealtimeChannel } from '@supabase/supabase-js';

interface RecentRoomInfo {
  roomId: string;
  roomCode: string;
  timestamp: number;
  messageCount: number;
  lastActivity: string | null;
  isExpired: boolean;
  expiresAt: string | null;
  unreadCount?: number;
}

export function HomeScreen() {
  const router = useRouter();
  const { width: windowWidth } = useWindowDimensions();
  const isDesktop = windowWidth >= 768;
  const [roomCode, setRoomCode] = useState('');
  const [expirationHours, setExpirationHours] = useState('24');
  const [loading, setLoading] = useState(false);
  const [recentRoom, setRecentRoom] = useState<RecentRoomInfo | null>(null);
  const channelRef = useRef<RealtimeChannel | null>(null);
  const scrollViewRef = useRef<ScrollView>(null);
  const joinCardRef = useRef<Animated.View>(null);

  const loadRecentRoom = useCallback(async () => {
    const room = await SessionManager.getLastVisitedRoom();
    if (!room) {
      setRecentRoom(null);
      return;
    }

    const oneDayAgo = Date.now() - 24 * 60 * 60 * 1000;
    if (room.timestamp <= oneDayAgo) {
      setRecentRoom(null);
      return;
    }

    const { data: roomData } = await supabase
      .from('chat_rooms')
      .select('id, expires_at')
      .eq('id', room.roomId)
      .maybeSingle();

    const isExpired = roomData?.expires_at
      ? new Date(roomData.expires_at) < new Date()
      : false;

    const { count } = await supabase
      .from('messages')
      .select('*', { count: 'exact', head: true })
      .eq('room_id', room.roomId);

    const { data: lastMsg } = await supabase
      .from('messages')
      .select('created_at')
      .eq('room_id', room.roomId)
      .order('created_at', { ascending: false })
      .limit(1)
      .maybeSingle();

    const unreadCounts = await LastViewedService.getUnreadCounts();
    const unreadCount = unreadCounts.get(room.roomId) || 0;

    setRecentRoom({
      roomId: room.roomId,
      roomCode: room.roomCode,
      timestamp: room.timestamp,
      messageCount: count ?? 0,
      lastActivity: lastMsg?.created_at ?? null,
      isExpired,
      expiresAt: roomData?.expires_at ?? null,
      unreadCount,
    });
  }, []);

  useFocusEffect(
    useCallback(() => {
      loadRecentRoom();
    }, [loadRecentRoom])
  );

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

  useEffect(() => {
    if (!recentRoom?.roomId || recentRoom.isExpired) return;

    if (channelRef.current) {
      supabase.removeChannel(channelRef.current);
    }

    const channel = supabase
      .channel(`home:${recentRoom.roomId}`)
      .on(
        'postgres_changes',
        {
          event: 'INSERT',
          schema: 'public',
          table: 'messages',
          filter: `room_id=eq.${recentRoom.roomId}`,
        },
        async (payload) => {
          const msg = payload.new as { created_at: string; session_id: string };
          const sessionId = await SessionManager.getSessionId();

          setRecentRoom((prev) => {
            if (!prev) return prev;

            const isOwnMessage = msg.session_id === sessionId;
            const newUnreadCount = isOwnMessage
              ? prev.unreadCount
              : (prev.unreadCount || 0) + 1;

            return {
              ...prev,
              messageCount: prev.messageCount + 1,
              lastActivity: msg.created_at,
              unreadCount: newUnreadCount,
            };
          });
        }
      )
      .subscribe();

    channelRef.current = channel;

    return () => {
      supabase.removeChannel(channel);
      channelRef.current = null;
    };
  }, [recentRoom?.roomId, recentRoom?.isExpired]);

  const handleRejoinLastRoom = () => {
    if (recentRoom) {
      router.push(`/chat/${recentRoom.roomCode}`);
    }
  };

  const formatTimeAgo = (dateStr: string) => {
    const diff = Date.now() - new Date(dateStr).getTime();
    const mins = Math.floor(diff / 60000);
    if (mins < 1) return 'Just now';
    if (mins < 60) return `${mins}m ago`;
    const hours = Math.floor(mins / 60);
    if (hours < 24) return `${hours}h ago`;
    const days = Math.floor(hours / 24);
    return `${days}d ago`;
  };

  const handleCreateRoom = async () => {
    setLoading(true);
    const hours = parseInt(expirationHours) || 24;
    const result = await DatabaseService.createChatRoom(hours);

    if (result.rateLimitError) {
      Alert.alert('Rate Limit Exceeded', result.rateLimitError);
    } else if (result.room) {
      router.push(`/chat/${result.room.id}`);
    } else {
      Alert.alert('Error', 'Failed to create room. Please try again.');
    }
    setLoading(false);
  };

  const handleJoinInputFocus = () => {
    setTimeout(() => {
      joinCardRef.current?.measureLayout(
        scrollViewRef.current as any,
        (_x, y) => {
          scrollViewRef.current?.scrollTo({ y: y - 20, animated: true });
        },
        () => {
          scrollViewRef.current?.scrollToEnd({ animated: true });
        }
      );
    }, 100);
  };

  const handleJoinRoom = async () => {
    if (!roomCode.trim()) {
      Alert.alert('Error', 'Please enter a room code');
      return;
    }

    setLoading(true);
    const room = await DatabaseService.getChatRoomByCode(roomCode.trim());

    if (room) {
      router.push(`/chat/${room.id}`);
    } else {
      Alert.alert('Error', 'Room not found. Please check the code.');
    }
    setLoading(false);
  };

  return (
    <SafeAreaView style={styles.container} edges={['top', 'left', 'right']}>
      <StatusBar style="light" />
      <KeyboardAvoidingView
        style={styles.flex}
        behavior={Platform.OS === 'ios' ? 'padding' : 'height'}
        keyboardVerticalOffset={Platform.OS === 'ios' ? 0 : 24}>
        <ScrollView
          ref={scrollViewRef}
          style={styles.flex}
          contentContainerStyle={[
            styles.scrollContent,
            isDesktop && styles.scrollContentDesktop,
          ]}
          showsVerticalScrollIndicator={false}
          keyboardShouldPersistTaps="handled">
          <View style={[
            styles.innerContainer,
            isDesktop && styles.innerContainerDesktop,
          ]}>
          <Animated.View entering={FadeInDown.duration(500).delay(100)} style={styles.header}>
            <Image source={require('@/assets/m.png')} style={[styles.logo, isDesktop && styles.logoDesktop]} resizeMode="contain" />
            <Text style={[styles.subtitle, isDesktop && styles.subtitleDesktop]}>
              Chat freely without identity. Messages disappear automatically.
            </Text>
          </Animated.View>

          {recentRoom && (
            <Animated.View entering={FadeInDown.duration(500).delay(200)}>
              <TouchableOpacity
                style={[
                  styles.lastRoomCard,
                  recentRoom.isExpired && styles.lastRoomCardExpired,
                ]}
                onPress={handleRejoinLastRoom}
                disabled={recentRoom.isExpired}>
                <View style={styles.lastRoomHeader}>
                  <View style={styles.lastRoomHeaderLeft}>
                    <Clock size={20} color={recentRoom.isExpired ? '#666' : '#4CAF50'} />
                    <Text
                      style={[
                        styles.lastRoomTitle,
                        recentRoom.isExpired && styles.lastRoomTitleExpired,
                      ]}>
                      Recent Room
                    </Text>
                    {!recentRoom.isExpired && (recentRoom.unreadCount ?? 0) > 0 && (
                      <View style={styles.unreadBadge}>
                        <Text style={styles.unreadBadgeText}>
                          {recentRoom.unreadCount! > 99 ? '99+' : recentRoom.unreadCount}
                        </Text>
                      </View>
                    )}
                  </View>
                  {!recentRoom.isExpired && recentRoom.lastActivity && (
                    <View style={styles.liveBadge}>
                      <View style={styles.liveDot} />
                      <Text style={styles.liveText}>Live</Text>
                    </View>
                  )}
                  {recentRoom.isExpired && (
                    <View style={styles.expiredBadge}>
                      <Text style={styles.expiredBadgeText}>Expired</Text>
                    </View>
                  )}
                </View>
                <Text
                  style={[
                    styles.lastRoomCode,
                    recentRoom.isExpired && styles.lastRoomCodeExpired,
                  ]}>
                  {recentRoom.roomCode}
                </Text>
                <View style={styles.lastRoomStats}>
                  <View style={styles.statItem}>
                    <MessageCircle size={14} color={recentRoom.isExpired ? '#555' : '#888'} />
                    <Text
                      style={[
                        styles.statText,
                        recentRoom.isExpired && styles.statTextExpired,
                      ]}>
                      {recentRoom.messageCount} messages
                    </Text>
                  </View>
                  {recentRoom.lastActivity && (
                    <View style={styles.statItem}>
                      <Clock size={14} color={recentRoom.isExpired ? '#555' : '#888'} />
                      <Text
                        style={[
                          styles.statText,
                          recentRoom.isExpired && styles.statTextExpired,
                        ]}>
                        {formatTimeAgo(recentRoom.lastActivity)}
                      </Text>
                    </View>
                  )}
                </View>
                {!recentRoom.isExpired && (
                  <Text style={styles.lastRoomSubtitle}>Tap to rejoin</Text>
                )}
              </TouchableOpacity>
            </Animated.View>
          )}

          <Animated.View entering={FadeInDown.duration(500).delay(300)} style={styles.card}>
            <Text style={styles.cardTitle}>Create New Room</Text>
            <Text style={styles.label}>Message expiration (hours)</Text>
            <TextInput
              style={styles.input}
              value={expirationHours}
              onChangeText={setExpirationHours}
              keyboardType="numeric"
              placeholder="24"
              placeholderTextColor="#666"
            />
            <TouchableOpacity
              style={[styles.button, styles.primaryButton]}
              onPress={handleCreateRoom}
              disabled={loading}>
              {loading ? (
                <ActivityIndicator color="#fff" />
              ) : (
                <>
                  <Plus size={20} color="#fff" />
                  <Text style={styles.buttonText}>Create Room</Text>
                </>
              )}
            </TouchableOpacity>
          </Animated.View>

          <Animated.View entering={FadeInDown.duration(400).delay(400)} style={styles.divider}>
            <View style={styles.dividerLine} />
            <Text style={styles.dividerText}>OR</Text>
            <View style={styles.dividerLine} />
          </Animated.View>

          <Animated.View entering={FadeInDown.duration(500).delay(500)} ref={joinCardRef} style={styles.card}>
            <Text style={styles.cardTitle}>Join Existing Room</Text>
            <Text style={styles.label}>Room Code</Text>
            <TextInput
              style={styles.input}
              value={roomCode}
              onChangeText={setRoomCode}
              placeholder="Enter 6-digit code"
              placeholderTextColor="#666"
              autoCapitalize="characters"
              maxLength={6}
              onFocus={handleJoinInputFocus}
            />
            <TouchableOpacity
              style={[styles.button, styles.secondaryButton]}
              onPress={handleJoinRoom}
              disabled={loading}>
              {loading ? (
                <ActivityIndicator color="#4CAF50" />
              ) : (
                <>
                  <LogIn size={20} color="#4CAF50" />
                  <Text style={[styles.buttonText, styles.secondaryButtonText]}>
                    Join Room
                  </Text>
                </>
              )}
            </TouchableOpacity>
          </Animated.View>
          </View>
        </ScrollView>
      </KeyboardAvoidingView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: '#0a0a0a',
  },
  flex: {
    flex: 1,
  },
  scrollContent: {
    flexGrow: 1,
    padding: 20,
    paddingBottom: 40,
    justifyContent: 'center',
  },
  scrollContentDesktop: {
    alignItems: 'center',
    paddingVertical: 60,
  },
  innerContainer: {
    width: '100%',
  },
  innerContainerDesktop: {
    maxWidth: 480,
    width: '100%',
  },
  header: {
    marginBottom: 40,
    alignItems: 'center',
  },
  logo: {
    width: 80,
    height: 80,
    marginBottom: 12,
  },
  logoDesktop: {
    width: 100,
    height: 100,
  },
  subtitle: {
    fontSize: 16,
    color: '#888',
    textAlign: 'center',
    lineHeight: 24,
  },
  subtitleDesktop: {
    fontSize: 18,
    lineHeight: 28,
  },
  card: {
    backgroundColor: '#1a1a1a',
    borderRadius: 16,
    padding: 20,
    borderWidth: 1,
    borderColor: '#333',
  },
  cardTitle: {
    fontSize: 20,
    fontWeight: '600',
    color: '#fff',
    marginBottom: 16,
  },
  label: {
    fontSize: 14,
    color: '#888',
    marginBottom: 8,
  },
  input: {
    backgroundColor: '#0a0a0a',
    borderWidth: 1,
    borderColor: '#333',
    borderRadius: 8,
    padding: 12,
    fontSize: 16,
    color: '#fff',
    marginBottom: 16,
  },
  button: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    padding: 16,
    borderRadius: 8,
    gap: 8,
  },
  primaryButton: {
    backgroundColor: '#4CAF50',
  },
  secondaryButton: {
    backgroundColor: 'transparent',
    borderWidth: 1,
    borderColor: '#4CAF50',
  },
  buttonText: {
    fontSize: 16,
    fontWeight: '600',
    color: '#fff',
  },
  secondaryButtonText: {
    color: '#4CAF50',
  },
  divider: {
    flexDirection: 'row',
    alignItems: 'center',
    marginVertical: 24,
  },
  dividerLine: {
    flex: 1,
    height: 1,
    backgroundColor: '#333',
  },
  dividerText: {
    color: '#666',
    marginHorizontal: 16,
    fontSize: 14,
  },
  lastRoomCard: {
    backgroundColor: '#1a1a1a',
    borderRadius: 16,
    padding: 20,
    borderWidth: 2,
    borderColor: '#4CAF50',
    marginBottom: 24,
  },
  lastRoomCardExpired: {
    borderColor: '#333',
    opacity: 0.7,
  },
  lastRoomHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginBottom: 12,
  },
  lastRoomHeaderLeft: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
  },
  lastRoomTitle: {
    fontSize: 16,
    fontWeight: '600',
    color: '#4CAF50',
  },
  lastRoomTitleExpired: {
    color: '#666',
  },
  liveBadge: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    backgroundColor: 'rgba(76, 175, 80, 0.15)',
    paddingHorizontal: 10,
    paddingVertical: 4,
    borderRadius: 12,
  },
  liveDot: {
    width: 6,
    height: 6,
    borderRadius: 3,
    backgroundColor: '#4CAF50',
  },
  liveText: {
    fontSize: 12,
    fontWeight: '600',
    color: '#4CAF50',
  },
  expiredBadge: {
    backgroundColor: 'rgba(255, 255, 255, 0.08)',
    paddingHorizontal: 10,
    paddingVertical: 4,
    borderRadius: 12,
  },
  expiredBadgeText: {
    fontSize: 12,
    fontWeight: '600',
    color: '#666',
  },
  unreadBadge: {
    backgroundColor: '#FF5252',
    minWidth: 22,
    height: 22,
    borderRadius: 11,
    alignItems: 'center',
    justifyContent: 'center',
    paddingHorizontal: 6,
    marginLeft: 4,
  },
  unreadBadgeText: {
    fontSize: 11,
    fontWeight: '700',
    color: '#fff',
  },
  lastRoomCode: {
    fontSize: 28,
    fontWeight: 'bold',
    color: '#fff',
    letterSpacing: 4,
    marginBottom: 8,
  },
  lastRoomCodeExpired: {
    color: '#555',
  },
  lastRoomStats: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 16,
    marginBottom: 8,
  },
  statItem: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
  },
  statText: {
    fontSize: 13,
    color: '#888',
  },
  statTextExpired: {
    color: '#555',
  },
  lastRoomSubtitle: {
    fontSize: 12,
    color: '#888',
    marginTop: 4,
  },
});
