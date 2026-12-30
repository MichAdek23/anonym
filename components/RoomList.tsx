import { useState } from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';
import { useRouter } from 'expo-router';
import { ChevronRight, MessageCircle, X } from 'lucide-react-native';
import { useNow } from '@/hooks/useNow';
import { usePolling } from '@/hooks/usePolling';
import { ApiError } from '@/lib/api';
import { formatCode } from '@/lib/crypto';
import { formatTimeLeft } from '@/lib/dateUtils';
import { fetchRoom, forgetExpired, forgetRoom, getRooms } from '@/lib/rooms';
import { colors } from '@/lib/theme';
import { SavedRoom } from '@/types/chat';

/** Rooms this device can walk straight back into. */
export function RoomList() {
  const router = useRouter();
  const now = useNow(30_000);
  const [rooms, setRooms] = useState<SavedRoom[]>([]);
  const [unread, setUnread] = useState<Record<string, number>>({});
  const [leaving, setLeaving] = useState<string | null>(null);

  const load = async () => {
    await forgetExpired();
    const mine = async () =>
      (await getRooms()).filter((room) => !room.isLinkOwner);
    const saved = await mine();
    setRooms(saved);

    const counts = await Promise.all(
      saved.map(async (room) => {
        try {
          return [
            room.id,
            Math.max(0, (await fetchRoom(room)).count - room.readCount),
          ] as const;
        } catch (error) {
          if (error instanceof ApiError && error.status === 404)
            await forgetRoom(room.id);
          return [room.id, 0] as const;
        }
      }),
    );
    setUnread(Object.fromEntries(counts));
    setRooms(await mine());
  };
  usePolling(load, 15);

  if (rooms.length === 0) return null;

  const leave = async (room: SavedRoom) => {
    setLeaving(null);
    setRooms((all) => all.filter((r) => r.id !== room.id));
    await forgetRoom(room.id);
  };

  return (
    <View style={styles.container}>
      <Text style={styles.heading} accessibilityRole="header">
        Your rooms
      </Text>
      {rooms.map((room) => {
        const name = room.code
          ? formatCode(room.code)
          : (room.title ?? 'Private chat');
        const count = unread[room.id] ?? 0;
        if (leaving === room.id) {
          return (
            <View key={room.id} style={[styles.row, styles.confirm]}>
              <Text style={styles.confirmText}>
                Remove {name}?{' '}
                {room.code
                  ? 'You’ll need the code to return.'
                  : 'You won’t be able to return.'}
              </Text>
              <Pressable
                style={styles.small}
                onPress={() => setLeaving(null)}
                accessibilityRole="button"
              >
                <Text style={styles.smallText}>Keep</Text>
              </Pressable>
              <Pressable
                style={[styles.small, styles.danger]}
                onPress={() => leave(room)}
                accessibilityRole="button"
              >
                <Text style={[styles.smallText, styles.dangerText]}>
                  Remove
                </Text>
              </Pressable>
            </View>
          );
        }
        return (
          <View key={room.id} style={styles.row}>
            <Pressable
              style={styles.open}
              onPress={() => router.push(`/chat/${room.id}`)}
              accessibilityRole="button"
              accessibilityLabel={`Open ${name}${count ? `, ${count} unread` : ''}`}
            >
              <View style={styles.icon}>
                <MessageCircle size={19} color={colors.primary} />
              </View>
              <View style={styles.text}>
                <Text style={styles.name} numberOfLines={1}>
                  {name}
                </Text>
                <Text style={styles.time}>
                  {formatTimeLeft(room.expiresAt, now) ?? '0m'} left
                </Text>
              </View>
              {count > 0 ? (
                <View style={styles.badge}>
                  <Text style={styles.badgeText}>
                    {count > 99 ? '99+' : count}
                  </Text>
                </View>
              ) : (
                <ChevronRight size={18} color={colors.textFaint} />
              )}
            </Pressable>
            <Pressable
              style={styles.leave}
              onPress={() => setLeaving(room.id)}
              accessibilityRole="button"
              accessibilityLabel={`Remove ${name}`}
            >
              <X size={18} color={colors.textFaint} />
            </Pressable>
          </View>
        );
      })}
    </View>
  );
}

const styles = StyleSheet.create({
  container: { marginBottom: 22, gap: 8 },
  heading: {
    color: colors.text,
    fontSize: 17,
    fontWeight: '700',
    marginBottom: 2,
  },
  row: {
    flexDirection: 'row',
    alignItems: 'center',
    minHeight: 64,
    borderRadius: 16,
    backgroundColor: colors.surface,
  },
  open: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
    paddingLeft: 12,
    paddingVertical: 10,
  },
  icon: {
    width: 40,
    height: 40,
    borderRadius: 20,
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: colors.primarySoft,
  },
  text: { flex: 1 },
  name: { color: colors.text, fontSize: 16, fontWeight: '600' },
  time: { color: colors.textMuted, fontSize: 13, marginTop: 2 },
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
  leave: {
    width: 44,
    height: 44,
    alignItems: 'center',
    justifyContent: 'center',
  },
  confirm: { gap: 8, padding: 12 },
  confirmText: { flex: 1, color: colors.text, fontSize: 14, lineHeight: 19 },
  small: {
    height: 40,
    paddingHorizontal: 14,
    justifyContent: 'center',
    borderRadius: 12,
    backgroundColor: colors.surfaceRaised,
  },
  smallText: { color: colors.text, fontSize: 14, fontWeight: '600' },
  danger: { backgroundColor: 'rgba(255, 123, 114, 0.16)' },
  dangerText: { color: colors.danger },
});
