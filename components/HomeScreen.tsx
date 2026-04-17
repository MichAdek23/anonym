import {
  View,
  Text,
  TextInput,
  TouchableOpacity,
  StyleSheet,
  KeyboardAvoidingView,
  Platform,
  ActivityIndicator,
  ScrollView,
  useWindowDimensions,
  Image,
} from 'react-native';
import { useState, useEffect, useCallback, useRef } from 'react';
import { useRouter, useFocusEffect } from 'expo-router';
import { SafeAreaView } from 'react-native-safe-area-context';
import { StatusBar } from 'expo-status-bar';
import { useScreenshotProtection } from '@/hooks/useScreenshotProtection';
import Animated, { FadeInDown, useSharedValue, useAnimatedStyle, withTiming, runOnJS } from 'react-native-reanimated';
import { Gesture, GestureDetector } from 'react-native-gesture-handler';
import { DatabaseService } from '@/lib/database';
import { SessionManager } from '@/lib/sessionManager';
import { SubscriptionService } from '@/lib/subscriptionService';
import { LastViewedService } from '@/lib/lastViewedService';
import { supabase } from '@/lib/supabase';
import { Plus, LogIn, Clock, MessageCircle, Users, Link, Copy, Inbox, X, ChevronLeft, ChevronRight, Download, Smartphone } from 'lucide-react-native';
import * as Clipboard from 'expo-clipboard';
import { RealtimeChannel } from '@supabase/supabase-js';
import { parseUTCDate } from '@/lib/dateUtils';
import { deriveKeyFromCode, storeRoomKey, extractKeyFromUrl, extractRoomCodeFromUrl } from '@/lib/encryption';
import { LinearGradient } from 'expo-linear-gradient';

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
  const [dmName, setDmName] = useState('');
  const [dmExpirationHours, setDmExpirationHours] = useState('24');
  const [loading, setLoading] = useState(false);
  const [dmLoading, setDmLoading] = useState(false);
  const [createdDmLink, setCreatedDmLink] = useState<string | null>(null);
  const [hasActiveDmLink, setHasActiveDmLink] = useState(false);
  const [recentRooms, setRecentRooms] = useState<RecentRoomInfo[]>([]);
  const [activeRoomIndex, setActiveRoomIndex] = useState(0);
  const channelsRef = useRef<RealtimeChannel[]>([]);
  const scrollViewRef = useRef<ScrollView>(null);
  const joinCardRef = useRef<Animated.View>(null);
  const createCardRef = useRef<Animated.View>(null);
  const dmCardRef = useRef<Animated.View>(null);
  const swipeTranslateX = useSharedValue(0);
  const swipeOpacity = useSharedValue(1);

  const loadRecentRooms = useCallback(async () => {
    const rooms = await SessionManager.getRecentRooms();
    if (rooms.length === 0) {
      setRecentRooms([]);
      return;
    }

    const unreadCounts = await LastViewedService.getUnreadCounts();
    const loaded: RecentRoomInfo[] = [];

    for (const room of rooms) {
      const { data: roomData } = await supabase
        .from('chat_rooms')
        .select('id, expires_at')
        .eq('id', room.roomId)
        .maybeSingle() as any;

      const isExpired = roomData?.expires_at
        ? parseUTCDate(roomData.expires_at) < new Date()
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
        .maybeSingle() as any;

      loaded.push({
        roomId: room.roomId,
        roomCode: room.roomCode,
        timestamp: room.timestamp,
        messageCount: count ?? 0,
        lastActivity: lastMsg?.created_at ?? null,
        isExpired,
        expiresAt: roomData?.expires_at ?? null,
        unreadCount: unreadCounts.get(room.roomId) || 0,
      });
    }

    setRecentRooms(loaded);
    setActiveRoomIndex((prev) => Math.min(prev, Math.max(0, loaded.length - 1)));
  }, []);

  const checkActiveDmLink = useCallback(async () => {
    const links = await DatabaseService.getMyDmLinks();
    const active = links.some(
      (l) => l.is_active && parseUTCDate(l.link_expires_at).getTime() > Date.now()
    );
    setHasActiveDmLink(active);
  }, []);

  useFocusEffect(
    useCallback(() => {
      loadRecentRooms();
      checkActiveDmLink();
    }, [loadRecentRooms, checkActiveDmLink])
  );

  useScreenshotProtection();

  useEffect(() => {
    channelsRef.current.forEach((ch) => supabase.removeChannel(ch));
    channelsRef.current = [];

    const activeRooms = recentRooms.filter((r) => !r.isExpired);
    if (activeRooms.length === 0) return;

    activeRooms.forEach((room) => {
      const channel = supabase
        .channel(`home:${room.roomId}`)
        .on(
          'postgres_changes',
          {
            event: 'INSERT',
            schema: 'public',
            table: 'messages',
            filter: `room_id=eq.${room.roomId}`,
          },
          async (payload) => {
            const msg = payload.new as { created_at: string; session_id: string };
            const sessionId = await SessionManager.getSessionId();

            setRecentRooms((prev) =>
              prev.map((r) => {
                if (r.roomId !== room.roomId) return r;
                const isOwnMessage = msg.session_id === sessionId;
                return {
                  ...r,
                  messageCount: r.messageCount + 1,
                  lastActivity: msg.created_at,
                  unreadCount: isOwnMessage ? r.unreadCount : (r.unreadCount || 0) + 1,
                };
              })
            );
          }
        )
        .subscribe();

      channelsRef.current.push(channel);
    });

    return () => {
      channelsRef.current.forEach((ch) => supabase.removeChannel(ch));
      channelsRef.current = [];
    };
  }, [recentRooms.map((r) => r.roomId).join(',')]);

  const navigateToRoom = useCallback((index: number) => {
    setActiveRoomIndex(index);
    swipeTranslateX.value = 0;
    swipeOpacity.value = 1;
  }, []);

  const handleSwipeLeft = useCallback(() => {
    if (activeRoomIndex < recentRooms.length - 1) {
      swipeTranslateX.value = withTiming(-300, { duration: 200 });
      swipeOpacity.value = withTiming(0, { duration: 200 }, () => {
        runOnJS(navigateToRoom)(activeRoomIndex + 1);
      });
    }
  }, [activeRoomIndex, recentRooms.length, navigateToRoom]);

  const handleSwipeRight = useCallback(() => {
    if (activeRoomIndex > 0) {
      swipeTranslateX.value = withTiming(300, { duration: 200 });
      swipeOpacity.value = withTiming(0, { duration: 200 }, () => {
        runOnJS(navigateToRoom)(activeRoomIndex - 1);
      });
    }
  }, [activeRoomIndex, navigateToRoom]);

  const swipeGesture = Gesture.Pan()
    .activeOffsetX([-20, 20])
    .onUpdate((e) => {
      swipeTranslateX.value = e.translationX * 0.5;
    })
    .onEnd((e) => {
      if (e.translationX < -60) {
        runOnJS(handleSwipeLeft)();
      } else if (e.translationX > 60) {
        runOnJS(handleSwipeRight)();
      } else {
        swipeTranslateX.value = withTiming(0, { duration: 150 });
      }
    });

  const swipeAnimatedStyle = useAnimatedStyle(() => ({
    transform: [{ translateX: swipeTranslateX.value }],
    opacity: swipeOpacity.value,
  }));

  const handleDismissRoom = useCallback(async (roomId: string) => {
    await SessionManager.removeRecentRoom(roomId);
    setRecentRooms((prev) => {
      const updated = prev.filter((r) => r.roomId !== roomId);
      setActiveRoomIndex((idx) => Math.min(idx, Math.max(0, updated.length - 1)));
      return updated;
    });
  }, []);

  const handleRejoinRoom = useCallback((roomCode: string) => {
    router.push(`/chat/${roomCode}`);
  }, [router]);

  const formatTimeAgo = (dateStr: string) => {
    const diff = Date.now() - parseUTCDate(dateStr).getTime();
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

    if (result.room) {
      router.push(`/chat/${result.room.id}`);
    }
    setLoading(false);
  };

  const scrollCardIntoView = (cardRef: React.RefObject<Animated.View | null>) => {
    setTimeout(() => {
      cardRef.current?.measureLayout(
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

  const handleJoinInputFocus = () => scrollCardIntoView(joinCardRef);
  const handleCreateInputFocus = () => scrollCardIntoView(createCardRef);
  const handleDmInputFocus = () => scrollCardIntoView(dmCardRef);

  const handleJoinRoom = async () => {
    if (!roomCode.trim()) {
      return;
    }

    setLoading(true);
    let code = roomCode.trim();
    let keyFromUrl: string | null = null;

    if (code.includes('manonym.buzz') || code.includes('/join/')) {
      keyFromUrl = extractKeyFromUrl(code);
      const extracted = extractRoomCodeFromUrl(code);
      if (extracted) code = extracted;
    }

    const room = await DatabaseService.getChatRoomByCode(code);

    if (room) {
      const key = keyFromUrl || room.encryption_key || await deriveKeyFromCode(code);
      await storeRoomKey(room.id, key);
      router.push(`/chat/${room.id}`);
    }
    setLoading(false);
  };

  const handleCreateDmLink = async () => {
    setDmLoading(true);
    const hours = parseInt(dmExpirationHours) || 24;
    const result = await DatabaseService.createDmLink(hours, dmName.trim() || undefined);

    if (result.link) {
      const url = `https://manonym.buzz/dm/${result.link.link_code}`;
      setCreatedDmLink(url);
      setHasActiveDmLink(true);
      await Clipboard.setStringAsync(url);
    }
    setDmLoading(false);
  };

  const handleCopyDmLink = async () => {
    if (createdDmLink) {
      await Clipboard.setStringAsync(createdDmLink);
    }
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
          keyboardShouldPersistTaps="handled"
          keyboardDismissMode="interactive">
          <View style={[
            styles.innerContainer,
            isDesktop && styles.innerContainerDesktop,
          ]}>
          <Animated.View entering={FadeInDown.duration(500).delay(100)} style={styles.header}>
            <Image source={require('@/assets/m.png')} style={[styles.logo, isDesktop && styles.logoDesktop]} resizeMode="contain" />
            <Text style={styles.title}>MANONYM</Text>
            <Text style={[styles.subtitle, isDesktop && styles.subtitleDesktop]}>
              Chat freely without identity. Messages disappear automatically.
            </Text>
          </Animated.View>

          {recentRooms.length > 0 && (() => {
            const room = recentRooms[activeRoomIndex];
            if (!room) return null;
            return (
              <Animated.View entering={FadeInDown.duration(500).delay(200)}>
                <GestureDetector gesture={swipeGesture}>
                  <Animated.View style={[swipeAnimatedStyle, { overflow: 'hidden' }]}>
                    <TouchableOpacity
                      activeOpacity={0.9}
                      onPress={() => handleRejoinRoom(room.roomCode)}
                      disabled={room.isExpired}>
                      <LinearGradient
                        colors={room.isExpired ? ['#1a1a1a', '#0a0a0a'] : ['#1e1e1e', '#111']}
                        style={[
                          styles.lastRoomCard,
                          room.isExpired && styles.lastRoomCardExpired,
                        ]}>
                      <View style={styles.lastRoomHeader}>
                        <View style={styles.lastRoomHeaderLeft}>
                          <Clock size={20} color={room.isExpired ? '#666' : '#4CAF50'} />
                          <Text
                            style={[
                              styles.lastRoomTitle,
                              room.isExpired && styles.lastRoomTitleExpired,
                            ]}>
                            Recent Room
                          </Text>
                          {!room.isExpired && (room.unreadCount ?? 0) > 0 && (
                            <View style={styles.unreadBadge}>
                              <Text style={styles.unreadBadgeText}>
                                {room.unreadCount! > 99 ? '99+' : room.unreadCount}
                              </Text>
                            </View>
                          )}
                        </View>
                        <View style={styles.lastRoomHeaderRight}>
                          {!room.isExpired && room.lastActivity && (
                            <View style={styles.liveBadge}>
                              <View style={styles.liveDot} />
                              <Text style={styles.liveText}>Live</Text>
                            </View>
                          )}
                          {room.isExpired && (
                            <View style={styles.expiredBadge}>
                              <Text style={styles.expiredBadgeText}>Expired</Text>
                            </View>
                          )}
                          <TouchableOpacity
                            style={styles.dismissButton}
                            onPress={() => handleDismissRoom(room.roomId)}
                            hitSlop={{ top: 10, bottom: 10, left: 10, right: 10 }}>
                            <X size={16} color="#666" />
                          </TouchableOpacity>
                        </View>
                      </View>
                      <Text
                        style={[
                          styles.lastRoomCode,
                          room.isExpired && styles.lastRoomCodeExpired,
                        ]}>
                        {room.roomCode}
                      </Text>
                      <View style={styles.lastRoomStats}>
                        <View style={styles.statItem}>
                          <MessageCircle size={14} color={room.isExpired ? '#555' : '#888'} />
                          <Text
                            style={[
                              styles.statText,
                              room.isExpired && styles.statTextExpired,
                            ]}>
                            {room.messageCount} messages
                          </Text>
                        </View>
                        {room.lastActivity && (
                          <View style={styles.statItem}>
                            <Clock size={14} color={room.isExpired ? '#555' : '#888'} />
                            <Text
                              style={[
                                styles.statText,
                                room.isExpired && styles.statTextExpired,
                              ]}>
                              {formatTimeAgo(room.lastActivity)}
                            </Text>
                          </View>
                        )}
                      </View>
                       {!room.isExpired && (
                        <Text style={styles.lastRoomSubtitle}>Tap to rejoin</Text>
                      )}
                      </LinearGradient>
                    </TouchableOpacity>
                  </Animated.View>
                </GestureDetector>
                {recentRooms.length > 1 && (
                  <View style={styles.paginationRow}>
                    <TouchableOpacity
                      onPress={handleSwipeRight}
                      disabled={activeRoomIndex === 0}
                      style={[styles.navArrow, activeRoomIndex === 0 && styles.navArrowDisabled]}>
                      <ChevronLeft size={18} color={activeRoomIndex === 0 ? '#333' : '#888'} />
                    </TouchableOpacity>
                    <View style={styles.dotContainer}>
                      {recentRooms.map((_, i) => (
                        <View
                          key={i}
                          style={[
                            styles.dot,
                            i === activeRoomIndex && styles.dotActive,
                          ]}
                        />
                      ))}
                    </View>
                    <TouchableOpacity
                      onPress={handleSwipeLeft}
                      disabled={activeRoomIndex === recentRooms.length - 1}
                      style={[styles.navArrow, activeRoomIndex === recentRooms.length - 1 && styles.navArrowDisabled]}>
                      <ChevronRight size={18} color={activeRoomIndex === recentRooms.length - 1 ? '#333' : '#888'} />
                    </TouchableOpacity>
                  </View>
                )}
              </Animated.View>
            );
          })()}

          <Animated.View entering={FadeInDown.duration(500).delay(300)} ref={createCardRef} style={styles.card}>
            <LinearGradient
              colors={['rgba(255,255,255,0.05)', 'rgba(255,255,255,0.02)']}
              style={styles.cardGradient}
            >
              <Text style={styles.cardTitle}>Create New Room</Text>
              <Text style={styles.label}>Message expiration (hours)</Text>
              <TextInput
                style={styles.input}
                value={expirationHours}
                onChangeText={setExpirationHours}
                keyboardType="numeric"
                placeholder="24"
                placeholderTextColor="#666"
                onFocus={handleCreateInputFocus}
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
            </LinearGradient>
          </Animated.View>

          <Animated.View entering={FadeInDown.duration(400).delay(400)} style={styles.divider}>
            <View style={styles.dividerLine} />
            <Text style={styles.dividerText}>OR</Text>
            <View style={styles.dividerLine} />
          </Animated.View>

          <Animated.View entering={FadeInDown.duration(500).delay(500)} ref={joinCardRef} style={styles.card}>
            <LinearGradient
              colors={['rgba(255,255,255,0.05)', 'rgba(255,255,255,0.02)']}
              style={styles.cardGradient}
            >
              <Text style={styles.cardTitle}>Join Existing Room</Text>
              <Text style={styles.label}>Invite link or room code</Text>
              <TextInput
                style={styles.input}
                value={roomCode}
                onChangeText={setRoomCode}
                placeholder="Paste invite link or enter code"
                placeholderTextColor="#666"
                autoCapitalize="none"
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
            </LinearGradient>
          </Animated.View>

          <Animated.View entering={FadeInDown.duration(400).delay(600)} style={styles.divider}>
            <View style={styles.dividerLine} />
            <Text style={styles.dividerText}>DM</Text>
            <View style={styles.dividerLine} />
          </Animated.View>

          <Animated.View entering={FadeInDown.duration(500).delay(700)} ref={dmCardRef} style={styles.card}>
            <View style={styles.dmCardHeader}>
              <Text style={styles.cardTitle}>Create DM Link</Text>
            </View>
            <Text style={styles.dmDescription}>
              Share a link and let people message you anonymously
            </Text>
            {Platform.OS === 'web' ? (
              <View style={styles.downloadPrompt}>
                <View style={styles.downloadIconContainer}>
                  <Smartphone size={32} color="#4CAF50" />
                </View>
                <Text style={styles.downloadTitle}>Available on the App</Text>
                <Text style={styles.downloadDescription}>
                  DM link creation is only available on the Manonym mobile app. Download it to generate and manage your anonymous DM links.
                </Text>
                <TouchableOpacity
                  style={[styles.button, styles.downloadButton]}
                  onPress={() => {
                    if (typeof window !== 'undefined') {
                      window.open('https://manonym.buzz', '_blank');
                    }
                  }}
                  activeOpacity={0.7}>
                  <Download size={20} color="#fff" />
                  <Text style={styles.buttonText}>Download the App</Text>
                </TouchableOpacity>
              </View>
            ) : (
              <>
                <Text style={styles.label}>Display name (optional)</Text>
                <TextInput
                  style={styles.input}
                  value={dmName}
                  onChangeText={setDmName}
                  placeholder="e.g. Ask me anything"
                  placeholderTextColor="#666"
                  maxLength={50}
                  onFocus={handleDmInputFocus}
                />
                <Text style={styles.label}>Chat expiration (hours)</Text>
                <TextInput
                  style={styles.input}
                  value={dmExpirationHours}
                  onChangeText={setDmExpirationHours}
                  keyboardType="numeric"
                  placeholder="24"
                  placeholderTextColor="#666"
                  onFocus={handleDmInputFocus}
                />
                <TouchableOpacity
                  style={[styles.button, styles.dmButton, hasActiveDmLink && styles.dmButtonDisabled]}
                  onPress={handleCreateDmLink}
                  disabled={dmLoading || hasActiveDmLink}>
                  {dmLoading ? (
                    <ActivityIndicator color="#fff" />
                  ) : (
                    <>
                      <Link size={20} color={hasActiveDmLink ? '#888' : '#fff'} />
                      <Text style={[styles.buttonText, hasActiveDmLink && styles.buttonTextDisabled]}>
                        {hasActiveDmLink ? 'DM Link Active' : 'Generate DM Link'}
                      </Text>
                    </>
                  )}
                </TouchableOpacity>
                {hasActiveDmLink && !createdDmLink && (
                  <Text style={styles.activeLinkHint}>
                    You already have an active DM link. Check your inbox to manage it.
                  </Text>
                )}
                {createdDmLink && (
                  <TouchableOpacity
                    style={styles.createdLinkBox}
                    onPress={handleCopyDmLink}
                    activeOpacity={0.7}>
                    <Text style={styles.createdLinkText} numberOfLines={1}>
                      {createdDmLink}
                    </Text>
                    <Copy size={16} color="#4CAF50" />
                  </TouchableOpacity>
                )}
              </>
            )}
          </Animated.View>

          <Animated.View entering={FadeInDown.duration(400).delay(800)}>
            <TouchableOpacity
              style={styles.inboxButton}
              onPress={() => router.push('/(tabs)/inbox')}
              activeOpacity={0.7}>
              <Inbox size={18} color="#4CAF50" />
              <Text style={styles.inboxButtonText}>View DM Inbox</Text>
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
    marginBottom: 48,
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
  title: {
    fontSize: 28,
    fontWeight: '800',
    color: '#fff',
    letterSpacing: 4,
    marginBottom: 8,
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
    borderRadius: 24,
    borderWidth: 1,
    borderColor: 'rgba(255,255,255,0.1)',
    overflow: 'hidden',
  },
  cardGradient: {
    padding: 24,
  },
  cardTitle: {
    fontSize: 22,
    fontWeight: '700',
    color: '#fff',
    marginBottom: 20,
  },
  label: {
    fontSize: 13,
    color: '#aaa',
    marginBottom: 8,
    fontWeight: '600',
    textTransform: 'uppercase',
    letterSpacing: 0.5,
  },
  input: {
    backgroundColor: 'rgba(255,255,255,0.05)',
    borderWidth: 1,
    borderColor: 'rgba(255,255,255,0.1)',
    borderRadius: 12,
    padding: 14,
    fontSize: 16,
    color: '#fff',
    marginBottom: 20,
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
    borderRadius: 20,
    padding: 24,
    borderWidth: 1,
    borderColor: 'rgba(76, 175, 80, 0.3)',
    marginBottom: 24,
    overflow: 'hidden',
  },
  lastRoomCardExpired: {
    borderColor: '#333',
    opacity: 0.7,
  },
  lastRoomHeaderRight: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
  },
  dismissButton: {
    width: 28,
    height: 28,
    borderRadius: 14,
    backgroundColor: 'rgba(255, 255, 255, 0.08)',
    alignItems: 'center',
    justifyContent: 'center',
  },
  paginationRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    marginTop: 12,
    gap: 12,
  },
  navArrow: {
    padding: 4,
  },
  navArrowDisabled: {
    opacity: 0.3,
  },
  dotContainer: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
  },
  dot: {
    width: 8,
    height: 8,
    borderRadius: 4,
    backgroundColor: '#333',
  },
  dotActive: {
    backgroundColor: '#4CAF50',
    width: 10,
    height: 10,
    borderRadius: 5,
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
  dmCardHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
    marginBottom: 4,
  },
  dmDescription: {
    fontSize: 14,
    color: '#888',
    marginBottom: 16,
    lineHeight: 20,
  },
  downloadPrompt: {
    alignItems: 'center',
    paddingVertical: 12,
  },
  downloadIconContainer: {
    width: 64,
    height: 64,
    borderRadius: 16,
    backgroundColor: 'rgba(76, 175, 80, 0.1)',
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: 16,
  },
  downloadTitle: {
    fontSize: 17,
    fontWeight: '600',
    color: '#fff',
    marginBottom: 8,
  },
  downloadDescription: {
    fontSize: 14,
    color: '#888',
    textAlign: 'center',
    lineHeight: 20,
    marginBottom: 20,
    maxWidth: 300,
  },
  downloadButton: {
    backgroundColor: '#4CAF50',
    width: '100%',
  },
  dmButton: {
    backgroundColor: '#4CAF50',
  },
  dmButtonDisabled: {
    backgroundColor: '#2a2a2a',
  },
  buttonTextDisabled: {
    color: '#888',
  },
  activeLinkHint: {
    fontSize: 13,
    color: '#888',
    textAlign: 'center',
    marginTop: 10,
    lineHeight: 18,
  },
  createdLinkBox: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    backgroundColor: 'rgba(76, 175, 80, 0.08)',
    borderWidth: 1,
    borderColor: 'rgba(76, 175, 80, 0.2)',
    borderRadius: 8,
    padding: 12,
    marginTop: 12,
    gap: 8,
  },
  createdLinkText: {
    fontSize: 13,
    color: '#4CAF50',
    flex: 1,
    fontFamily: 'monospace',
  },
  inboxButton: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 8,
    borderWidth: 1,
    borderColor: 'rgba(76, 175, 80, 0.3)',
    borderRadius: 12,
    paddingVertical: 14,
    marginTop: 8,
  },
  inboxButtonText: {
    fontSize: 15,
    fontWeight: '600',
    color: '#4CAF50',
  },
});
