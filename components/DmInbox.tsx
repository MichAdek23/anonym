import { useState } from 'react';
import {
  ActivityIndicator,
  Platform,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  View,
} from 'react-native';
import * as Clipboard from 'expo-clipboard';
import { useRouter } from 'expo-router';
import { ChevronRight, Copy, Inbox, Pause, Play } from 'lucide-react-native';
import { Button } from '@/components/ui/Button';
import { ScreenHeader } from '@/components/ui/ScreenHeader';
import { useNow } from '@/hooks/useNow';
import { usePolling } from '@/hooks/usePolling';
import { errorMessage, WireRoom } from '@/lib/api';
import { getChatIdentity } from '@/lib/chatIdentity';
import { dmUrl } from '@/lib/config';
import { formatTimeLeft } from '@/lib/dateUtils';
import {
  fetchConversations,
  getLinks,
  getRooms,
  openConversation,
  setLinkActive,
} from '@/lib/rooms';
import { getBlockedChats } from '@/lib/safety';
import { colors } from '@/lib/theme';
import { Toast } from '@/lib/toast';
import { SavedLink } from '@/types/chat';

interface Conversation {
  room: WireRoom;
  unread: number;
}

interface InboxLink {
  link: SavedLink;
  conversations: Conversation[];
}

async function loadInbox(): Promise<InboxLink[]> {
  const [links, saved, blocked] = await Promise.all([
    getLinks(),
    getRooms(),
    getBlockedChats(),
  ]);
  const read = new Map(saved.map((room) => [room.id, room.readCount]));
  return Promise.all(
    links.map(async (link) => {
      const { rooms } = await fetchConversations(link);
      return {
        link,
        // A chat someone opened without writing anything is not worth showing yet.
        conversations: rooms
          .filter((room) => room.count > 0 && !blocked.has(room.id))
          .map((room) => ({
            room,
            unread: Math.max(0, room.count - (read.get(room.id) ?? 0)),
          })),
      };
    }),
  );
}

export function DmInbox() {
  const router = useRouter();
  const now = useNow(30_000);
  const [items, setItems] = useState<InboxLink[] | null>(null);
  const [error, setError] = useState<string | null>(null);

  const load = async () => {
    try {
      setItems(await loadInbox());
      setError(null);
    } catch (e) {
      setError(errorMessage(e));
    }
  };
  usePolling(load, 10);

  const copy = async (link: SavedLink) => {
    await Clipboard.setStringAsync(dmUrl(link.code));
    Toast.quick('Link copied');
  };

  const toggle = async (link: SavedLink) => {
    const show = (active: boolean) =>
      setItems((all) =>
        (all ?? []).map((item) =>
          item.link.id === link.id
            ? { ...item, link: { ...item.link, active } }
            : item,
        ),
      );
    show(!link.active);
    try {
      await setLinkActive(link.id, !link.active);
    } catch (e) {
      show(link.active);
      Toast.quick('Not changed', errorMessage(e));
    }
  };

  const open = async (link: SavedLink, room: WireRoom) => {
    await openConversation(link, room);
    router.push(`/chat/${room.id}`);
  };

  return (
    <ScrollView contentContainerStyle={styles.scroll}>
      <View style={styles.content}>
        <ScreenHeader title="Inbox" back={Platform.OS === 'web'} />
        {error && (
          <Text style={styles.error} accessibilityRole="alert">
            {error}
          </Text>
        )}
        {!items && !error && (
          <ActivityIndicator
            size="large"
            color={colors.primary}
            style={styles.loading}
          />
        )}

        {items?.length === 0 && (
          <View style={styles.empty}>
            <Inbox size={40} color={colors.textFaint} />
            <Text style={styles.emptyTitle}>No links yet</Text>
            <Text style={styles.emptyText}>
              Create a link, share it, and anonymous messages from people who
              open it show up here.
            </Text>
            <Button
              label="Create a link"
              onPress={() => router.push('/open')}
              style={styles.emptyButton}
            />
          </View>
        )}

        {items?.map(({ link, conversations }) => (
          <View key={link.id} style={styles.card}>
            <View style={styles.cardHeader}>
              <View style={styles.flex}>
                <Text style={styles.name} numberOfLines={1}>
                  {link.name ?? 'Anonymous link'}
                </Text>
                <Text style={styles.meta}>
                  {link.active ? '' : 'Paused · '}
                  {formatTimeLeft(link.expiresAt, now) ?? '0m'} left
                </Text>
              </View>
              <IconButton
                label={
                  link.active ? 'Stop taking new chats' : 'Take new chats again'
                }
                onPress={() => toggle(link)}
              >
                {link.active ? (
                  <Pause size={18} color={colors.textMuted} />
                ) : (
                  <Play size={18} color={colors.primary} />
                )}
              </IconButton>
              <IconButton label="Copy link" onPress={() => copy(link)}>
                <Copy size={18} color={colors.textMuted} />
              </IconButton>
            </View>

            {conversations.length === 0 && (
              <Text style={styles.none}>No messages yet.</Text>
            )}
            {conversations.map(({ room, unread }) => {
              const visitor = getChatIdentity(room.id, room.creator);
              return (
                <Pressable
                  key={room.id}
                  style={({ pressed }) => [
                    styles.row,
                    pressed && styles.rowPressed,
                  ]}
                  onPress={() => open(link, room)}
                  accessibilityRole="button"
                >
                  <View style={[styles.avatar, { borderColor: visitor.color }]}>
                    <Text style={styles.avatarText}>{visitor.avatar}</Text>
                  </View>
                  <View style={styles.flex}>
                    <Text style={styles.visitor}>{visitor.name}</Text>
                    <Text style={styles.meta}>
                      {room.count} {room.count === 1 ? 'message' : 'messages'}
                    </Text>
                  </View>
                  {unread > 0 ? (
                    <View style={styles.badge}>
                      <Text style={styles.badgeText}>
                        {unread > 99 ? '99+' : unread}
                      </Text>
                    </View>
                  ) : (
                    <ChevronRight size={18} color={colors.textFaint} />
                  )}
                </Pressable>
              );
            })}
          </View>
        ))}
      </View>
    </ScrollView>
  );
}

function IconButton({
  label,
  onPress,
  children,
}: {
  label: string;
  onPress: () => void;
  children: React.ReactNode;
}) {
  return (
    <Pressable
      style={styles.iconButton}
      onPress={onPress}
      accessibilityRole="button"
      accessibilityLabel={label}
    >
      {children}
    </Pressable>
  );
}

const styles = StyleSheet.create({
  scroll: { flexGrow: 1, alignItems: 'center', padding: 18, paddingBottom: 40 },
  content: { width: '100%', maxWidth: 560 },
  flex: { flex: 1 },
  loading: { marginTop: 60 },
  error: { color: colors.danger, fontSize: 14, marginBottom: 14 },
  empty: { alignItems: 'center', paddingTop: 60, paddingHorizontal: 20 },
  emptyTitle: {
    color: colors.text,
    fontSize: 20,
    fontWeight: '700',
    marginTop: 14,
  },
  emptyText: {
    color: colors.textMuted,
    fontSize: 15,
    lineHeight: 22,
    textAlign: 'center',
    marginTop: 6,
    maxWidth: 320,
  },
  emptyButton: { marginTop: 22, paddingHorizontal: 26 },
  card: {
    backgroundColor: colors.surface,
    borderRadius: 20,
    padding: 8,
    marginBottom: 14,
  },
  cardHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    paddingLeft: 10,
    paddingVertical: 4,
  },
  name: { color: colors.text, fontSize: 17, fontWeight: '700' },
  meta: { color: colors.textMuted, fontSize: 13, marginTop: 2 },
  iconButton: {
    width: 44,
    height: 44,
    alignItems: 'center',
    justifyContent: 'center',
  },
  none: {
    color: colors.textMuted,
    fontSize: 14,
    paddingHorizontal: 10,
    paddingTop: 4,
    paddingBottom: 12,
  },
  row: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
    padding: 10,
    borderRadius: 14,
  },
  rowPressed: { backgroundColor: colors.surfaceRaised },
  avatar: {
    width: 42,
    height: 42,
    borderRadius: 21,
    borderWidth: 1.5,
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: colors.bg,
  },
  avatarText: { fontSize: 20 },
  visitor: { color: colors.text, fontSize: 16, fontWeight: '600' },
  badge: {
    minWidth: 24,
    height: 24,
    paddingHorizontal: 7,
    borderRadius: 12,
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: colors.primary,
  },
  badgeText: { color: colors.onPrimary, fontSize: 13, fontWeight: '700' },
});
