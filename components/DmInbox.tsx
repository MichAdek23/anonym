import { useState, useEffect, useCallback, useRef } from 'react';
import {
  View,
  Text,
  StyleSheet,
  TouchableOpacity,
  FlatList,
  ActivityIndicator,
  useWindowDimensions,
} from 'react-native';
import { useRouter, useFocusEffect } from 'expo-router';
import { DatabaseService } from '@/lib/database';
import { supabase } from '@/lib/supabase';
import { LastViewedService } from '@/lib/lastViewedService';
import { SessionManager } from '@/lib/sessionManager';
import { DmLink, ChatRoom } from '@/types/database';
import { parseUTCDate } from '@/lib/dateUtils';
import { RealtimeChannel } from '@supabase/supabase-js';
import {
  MessageSquare,
  Link,
  Clock,
  ChevronRight,
  Copy,
  Power,
  PowerOff,
} from 'lucide-react-native';
import * as Clipboard from 'expo-clipboard';
import { Toast } from '@/lib/toast';
import Animated, { FadeInDown } from 'react-native-reanimated';

interface DmLinkWithConversations extends DmLink {
  conversations: ChatRoom[];
  totalMessages: number;
}

export function DmInbox() {
  const router = useRouter();
  const { width: windowWidth } = useWindowDimensions();
  const isDesktop = windowWidth >= 768;
  const [dmLinks, setDmLinks] = useState<DmLinkWithConversations[]>([]);
  const [loading, setLoading] = useState(true);
  const [unreadCounts, setUnreadCounts] = useState<Map<string, number>>(new Map());
  const roomsChannelRef = useRef<RealtimeChannel | null>(null);
  const messagesChannelRef = useRef<RealtimeChannel | null>(null);
  const dmLinkIdsRef = useRef<Set<string>>(new Set());
  const roomIdsRef = useRef<Set<string>>(new Set());
  const sessionIdRef = useRef<string | null>(null);

  const loadDmLinks = useCallback(async (showLoader = true) => {
    if (showLoader) setLoading(true);
    const links = await DatabaseService.getMyDmLinks();

    const enriched: DmLinkWithConversations[] = await Promise.all(
      links.map(async (link) => {
        const conversations = await DatabaseService.getDmConversations(link.id);

        let totalMessages = 0;
        for (const room of conversations) {
          const { count } = await supabase
            .from('messages')
            .select('*', { count: 'exact', head: true })
            .eq('room_id', room.id);
          totalMessages += count ?? 0;
        }

        return { ...link, conversations, totalMessages };
      })
    );

    dmLinkIdsRef.current = new Set(enriched.map((l) => l.id));
    const allRoomIds = enriched.flatMap((l) => l.conversations.map((c) => c.id));
    roomIdsRef.current = new Set(allRoomIds);

    const counts = await LastViewedService.getUnreadCountsForRooms(allRoomIds);
    setUnreadCounts(counts);

    if (!sessionIdRef.current) {
      sessionIdRef.current = await SessionManager.getSessionId();
    }

    setDmLinks(enriched);
    if (showLoader) setLoading(false);
  }, []);

  useFocusEffect(
    useCallback(() => {
      loadDmLinks();
    }, [loadDmLinks])
  );

  useEffect(() => {
    roomsChannelRef.current = supabase
      .channel('dm-inbox-rooms')
      .on(
        'postgres_changes',
        { event: 'INSERT', schema: 'public', table: 'chat_rooms' },
        (payload: any) => {
          const newRoom = payload.new;
          if (newRoom?.room_type === 'dm' && newRoom?.dm_link_id && dmLinkIdsRef.current.has(newRoom.dm_link_id)) {
            loadDmLinks(false);
          }
        }
      )
      .subscribe();

    messagesChannelRef.current = supabase
      .channel('dm-inbox-messages')
      .on(
        'postgres_changes',
        { event: 'INSERT', schema: 'public', table: 'messages' },
        (payload: any) => {
          const newMsg = payload.new;
          if (newMsg?.room_id && roomIdsRef.current.has(newMsg.room_id)) {
            setDmLinks((prev) =>
              prev.map((link) => {
                const match = link.conversations.some((c) => c.id === newMsg.room_id);
                if (match) return { ...link, totalMessages: link.totalMessages + 1 };
                return link;
              })
            );
            if (newMsg.session_id !== sessionIdRef.current) {
              setUnreadCounts((prev) => {
                const next = new Map(prev);
                next.set(newMsg.room_id, (next.get(newMsg.room_id) ?? 0) + 1);
                return next;
              });
            }
          }
        }
      )
      .subscribe();

    return () => {
      if (roomsChannelRef.current) roomsChannelRef.current.unsubscribe();
      if (messagesChannelRef.current) messagesChannelRef.current.unsubscribe();
    };
  }, [loadDmLinks]);

  const getDmLinkUrl = (linkCode: string) => {
    return `https://manonym.buzz/dm/${linkCode}`;
  };

  const handleCopyLink = async (linkCode: string) => {
    await Clipboard.setStringAsync(getDmLinkUrl(linkCode));
    Toast.show('Copied', 'DM link copied to clipboard');
  };

  const handleToggleActive = async (linkId: string, currentlyActive: boolean) => {
    await DatabaseService.toggleDmLink(linkId, !currentlyActive);
    setDmLinks((prev) =>
      prev.map((link) =>
        link.id === linkId ? { ...link, is_active: !currentlyActive } : link
      )
    );
  };

  const formatTimeRemaining = (expiresAt: string) => {
    const diff = parseUTCDate(expiresAt).getTime() - Date.now();
    if (diff <= 0) return 'Expired';
    const hours = Math.floor(diff / (60 * 60 * 1000));
    const mins = Math.floor((diff % (60 * 60 * 1000)) / (60 * 1000));
    if (hours > 24) return `${Math.floor(hours / 24)}d ${hours % 24}h`;
    if (hours > 0) return `${hours}h ${mins}m`;
    return `${mins}m`;
  };

  const isExpired = (expiresAt: string) => {
    return parseUTCDate(expiresAt).getTime() < Date.now();
  };

  const renderDmLink = ({ item, index }: { item: DmLinkWithConversations; index: number }) => {
    const expired = isExpired(item.link_expires_at);

    return (
      <Animated.View entering={FadeInDown.duration(400).delay(index * 80)}>
        <View style={[styles.linkCard, expired && styles.linkCardExpired]}>
          <View style={styles.linkHeader}>
            <View style={styles.linkHeaderLeft}>
              <View style={[styles.linkIcon, expired && styles.linkIconExpired]}>
                <Link size={18} color={expired ? '#555' : '#4CAF50'} />
              </View>
              <View>
                <Text style={[styles.linkName, expired && styles.textExpired]}>
                  {item.display_name || 'Anonymous DM'}
                </Text>
                <Text style={styles.linkCode}>{item.link_code}</Text>
              </View>
            </View>
            <View style={styles.linkActions}>
              {!expired && (
                <TouchableOpacity
                  onPress={() => handleToggleActive(item.id, item.is_active)}
                  style={styles.actionButton}
                  activeOpacity={0.7}>
                  {item.is_active ? (
                    <Power size={16} color="#4CAF50" />
                  ) : (
                    <PowerOff size={16} color="#666" />
                  )}
                </TouchableOpacity>
              )}
              {!expired && (
                <TouchableOpacity
                  onPress={() => handleCopyLink(item.link_code)}
                  style={styles.actionButton}
                  activeOpacity={0.7}>
                  <Copy size={16} color="#888" />
                </TouchableOpacity>
              )}
            </View>
          </View>

          <View style={styles.linkStats}>
            <View style={styles.statItem}>
              <MessageSquare size={13} color={expired ? '#444' : '#666'} />
              <Text style={[styles.statText, expired && styles.textMuted]}>
                {item.conversations.length} chats
              </Text>
            </View>
            <View style={styles.statItem}>
              <Clock size={13} color={expired ? '#444' : '#666'} />
              <Text style={[styles.statText, expired && styles.textMuted]}>
                {formatTimeRemaining(item.link_expires_at)}
              </Text>
            </View>
            {!item.is_active && !expired && (
              <View style={styles.pausedBadge}>
                <Text style={styles.pausedText}>Paused</Text>
              </View>
            )}
            {expired && (
              <View style={styles.expiredBadge}>
                <Text style={styles.expiredBadgeText}>Expired</Text>
              </View>
            )}
          </View>

          {item.conversations.length > 0 && (
            <View style={styles.conversationsList}>
              {item.conversations.slice(0, 5).map((room) => {
                const roomExpired = room.expires_at
                  ? parseUTCDate(room.expires_at).getTime() < Date.now()
                  : false;

                const unread = unreadCounts.get(room.id) ?? 0;

                return (
                  <TouchableOpacity
                    key={room.id}
                    style={[styles.conversationRow, roomExpired && styles.conversationRowExpired]}
                    onPress={() => router.push(`/chat/${room.room_code}`)}
                    disabled={roomExpired}
                    activeOpacity={0.7}>
                    <View style={styles.conversationLeft}>
                      <View
                        style={[
                          styles.conversationDot,
                          roomExpired && styles.conversationDotExpired,
                          unread > 0 && !roomExpired && styles.conversationDotUnread,
                        ]}
                      />
                      <Text style={[styles.conversationCode, roomExpired && styles.textMuted]}>
                        {room.room_code}
                      </Text>
                    </View>
                    <View style={styles.conversationRight}>
                      {unread > 0 && !roomExpired && (
                        <View style={styles.unreadBadge}>
                          <Text style={styles.unreadBadgeText}>
                            {unread > 99 ? '99+' : unread}
                          </Text>
                        </View>
                      )}
                      {!roomExpired && <ChevronRight size={16} color="#555" />}
                    </View>
                  </TouchableOpacity>
                );
              })}
              {item.conversations.length > 5 && (
                <Text style={styles.moreText}>
                  +{item.conversations.length - 5} more conversations
                </Text>
              )}
            </View>
          )}
        </View>
      </Animated.View>
    );
  };

  if (loading) {
    return (
      <View style={styles.loadingContainer}>
        <ActivityIndicator size="large" color="#4CAF50" />
      </View>
    );
  }

  if (dmLinks.length === 0) {
    return (
      <View style={styles.emptyContainer}>
        <MessageSquare size={40} color="#333" />
        <Text style={styles.emptyTitle}>No DM Links Yet</Text>
        <Text style={styles.emptyText}>
          Create a DM link from the Home tab and share it with others to receive anonymous messages.
        </Text>
      </View>
    );
  }

  return (
    <FlatList
      data={dmLinks}
      renderItem={renderDmLink}
      keyExtractor={(item) => item.id}
      contentContainerStyle={[
        styles.listContent,
        isDesktop && styles.listContentDesktop,
      ]}
      showsVerticalScrollIndicator={false}
    />
  );
}

const styles = StyleSheet.create({
  loadingContainer: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
  },
  emptyContainer: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    padding: 32,
  },
  emptyTitle: {
    fontSize: 18,
    fontWeight: '600',
    color: '#888',
    marginTop: 16,
    marginBottom: 8,
  },
  emptyText: {
    fontSize: 14,
    color: '#666',
    textAlign: 'center',
    lineHeight: 22,
    maxWidth: 300,
  },
  listContent: {
    padding: 16,
    paddingBottom: 40,
  },
  listContentDesktop: {
    maxWidth: 560,
    alignSelf: 'center',
    width: '100%',
  },
  linkCard: {
    backgroundColor: '#1a1a1a',
    borderRadius: 14,
    padding: 16,
    marginBottom: 12,
    borderWidth: 1,
    borderColor: '#2a2a2a',
  },
  linkCardExpired: {
    opacity: 0.6,
  },
  linkHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 12,
  },
  linkHeaderLeft: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
  },
  linkIcon: {
    width: 36,
    height: 36,
    borderRadius: 10,
    backgroundColor: 'rgba(76, 175, 80, 0.1)',
    alignItems: 'center',
    justifyContent: 'center',
  },
  linkIconExpired: {
    backgroundColor: 'rgba(255, 255, 255, 0.04)',
  },
  linkName: {
    fontSize: 16,
    fontWeight: '600',
    color: '#fff',
  },
  linkCode: {
    fontSize: 12,
    color: '#666',
    fontFamily: 'monospace',
    marginTop: 2,
  },
  linkActions: {
    flexDirection: 'row',
    gap: 4,
  },
  actionButton: {
    width: 34,
    height: 34,
    borderRadius: 8,
    backgroundColor: 'rgba(255, 255, 255, 0.05)',
    alignItems: 'center',
    justifyContent: 'center',
  },
  linkStats: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 16,
    marginBottom: 4,
  },
  statItem: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
  },
  statText: {
    fontSize: 13,
    color: '#666',
  },
  textExpired: {
    color: '#555',
  },
  textMuted: {
    color: '#444',
  },
  pausedBadge: {
    backgroundColor: 'rgba(255, 193, 7, 0.12)',
    paddingHorizontal: 8,
    paddingVertical: 2,
    borderRadius: 6,
  },
  pausedText: {
    fontSize: 11,
    fontWeight: '600',
    color: '#FFC107',
  },
  expiredBadge: {
    backgroundColor: 'rgba(255, 255, 255, 0.06)',
    paddingHorizontal: 8,
    paddingVertical: 2,
    borderRadius: 6,
  },
  expiredBadgeText: {
    fontSize: 11,
    fontWeight: '600',
    color: '#666',
  },
  conversationsList: {
    marginTop: 12,
    borderTopWidth: 1,
    borderTopColor: '#222',
    paddingTop: 12,
  },
  conversationRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingVertical: 10,
    paddingHorizontal: 8,
    borderRadius: 8,
  },
  conversationRowExpired: {
    opacity: 0.5,
  },
  conversationLeft: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
  },
  conversationRight: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
  },
  conversationDot: {
    width: 8,
    height: 8,
    borderRadius: 4,
    backgroundColor: '#4CAF50',
  },
  conversationDotExpired: {
    backgroundColor: '#444',
  },
  conversationDotUnread: {
    backgroundColor: '#FF5722',
  },
  unreadBadge: {
    backgroundColor: '#FF5722',
    minWidth: 20,
    height: 20,
    borderRadius: 10,
    alignItems: 'center',
    justifyContent: 'center',
    paddingHorizontal: 6,
  },
  unreadBadgeText: {
    color: '#fff',
    fontSize: 11,
    fontWeight: '700',
  },
  conversationCode: {
    fontSize: 14,
    fontWeight: '500',
    color: '#ccc',
    fontFamily: 'monospace',
  },
  moreText: {
    fontSize: 13,
    color: '#666',
    textAlign: 'center',
    marginTop: 8,
  },
});
