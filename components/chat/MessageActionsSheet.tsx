import { ReactNode, useEffect, useState } from 'react';
import { Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';
import {
  Ban,
  Copy,
  Flag,
  ImageDown,
  ListChecks,
  Sticker,
  Play,
  Plus,
  Reply,
  Share2,
} from 'lucide-react-native';
import { BottomSheet } from '@/components/ui/BottomSheet';
import { Message } from '@/types/chat';
import { QUICK_REACTIONS } from '@/lib/emoji';
import { colors } from '@/lib/theme';
import { EmojiGrid } from './EmojiGrid';
import { MediaThumb } from './MediaThumb';
import { describeMessage } from './MessageBubble';

interface MessageActionsSheetProps {
  message: Message | null;
  senderId: string;
  startWithEmojis: boolean;
  onClose: () => void;
  onReact: (messageId: string, emoji: string) => void;
  onReply: (message: Message) => void;
  onCopy: (message: Message) => void;
  onShareText: (message: Message) => void;
  onShareImage: (message: Message) => void;
  onSelect: (message: Message) => void;
  onKeepSticker: (message: Message) => void;
  onBlock: (message: Message) => void;
  onReport: (message: Message) => void;
}

export function MessageActionsSheet({
  message,
  senderId,
  startWithEmojis,
  onClose,
  onReact,
  onReply,
  onCopy,
  onShareText,
  onShareImage,
  onSelect,
  onKeepSticker,
  onBlock,
  onReport,
}: MessageActionsSheetProps) {
  // Keeps the last message on screen while the sheet animates out.
  const [shown, setShown] = useState<Message | null>(message);
  const [showAll, setShowAll] = useState(startWithEmojis);

  useEffect(() => {
    if (!message) return;
    setShown(message);
    setShowAll(startWithEmojis);
  }, [message, startWithEmojis]);

  if (!shown) return null;

  const mine = shown.reactions
    .filter((r) => r.senderId === senderId)
    .map((r) => r.emoji);

  const run = (action: () => void) => () => {
    onClose();
    action();
  };

  return (
    <BottomSheet
      visible={!!message}
      onClose={onClose}
      height={showAll ? 460 : undefined}
      accessibilityLabel="Message options"
    >
      <View style={styles.quickRow}>
        {QUICK_REACTIONS.map((emoji) => (
          <Pressable
            key={emoji}
            style={({ pressed }) => [
              styles.quick,
              mine.includes(emoji) && styles.quickMine,
              pressed && styles.quickPressed,
            ]}
            onPress={run(() => onReact(shown.id, emoji))}
            accessibilityRole="button"
            accessibilityState={{ selected: mine.includes(emoji) }}
            accessibilityLabel={`React with ${emoji}`}
          >
            <Text style={styles.quickEmoji} allowFontScaling={false}>
              {emoji}
            </Text>
          </Pressable>
        ))}
        <Pressable
          style={[styles.quick, styles.more, showAll && styles.quickMine]}
          onPress={() => setShowAll((v) => !v)}
          accessibilityRole="button"
          accessibilityLabel={showAll ? 'Fewer emoji' : 'More emoji'}
        >
          <Plus
            size={22}
            color={colors.text}
            style={{ transform: [{ rotate: showAll ? '45deg' : '0deg' }] }}
          />
        </Pressable>
      </View>

      {showAll ? (
        <EmojiGrid
          selected={mine}
          onSelect={(emoji) => {
            onClose();
            onReact(shown.id, emoji);
          }}
        />
      ) : (
        <ScrollView style={styles.menu}>
          <View style={styles.preview}>
            {shown.media?.kind === 'image' && (
              <MediaThumb media={shown.media} style={styles.thumb} />
            )}
            {shown.media?.kind === 'video' && (
              <View style={[styles.thumb, styles.videoThumb]}>
                <Play size={16} color="#fff" fill="#fff" />
              </View>
            )}
            <Text style={styles.previewText} numberOfLines={2}>
              {describeMessage(shown)}
            </Text>
          </View>

          <Action
            icon={<Reply size={21} color={colors.text} />}
            label="Reply"
            onPress={run(() => onReply(shown))}
          />
          {shown.media?.sticker && (
            <Action
              icon={<Sticker size={20} color={colors.text} />}
              label="Add to my stickers"
              onPress={run(() => onKeepSticker(shown))}
            />
          )}
          {!!shown.content && (
            <>
              <Action
                icon={<Copy size={20} color={colors.text} />}
                label="Copy text"
                onPress={run(() => onCopy(shown))}
              />
              <Action
                icon={<Share2 size={20} color={colors.text} />}
                label="Share text"
                onPress={run(() => onShareText(shown))}
              />
            </>
          )}
          <Action
            icon={<ImageDown size={20} color={colors.text} />}
            label="Share as image"
            onPress={run(() => onShareImage(shown))}
          />
          <Action
            icon={<ListChecks size={20} color={colors.text} />}
            label="Select messages"
            onPress={run(() => onSelect(shown))}
          />
          {shown.senderId !== senderId && (
            <>
              <Action
                icon={<Ban size={20} color={colors.danger} />}
                label="Block this person"
                danger
                onPress={run(() => onBlock(shown))}
              />
              <Action
                icon={<Flag size={20} color={colors.danger} />}
                label="Report"
                danger
                onPress={run(() => onReport(shown))}
              />
            </>
          )}
        </ScrollView>
      )}
    </BottomSheet>
  );
}

function Action({
  icon,
  label,
  danger,
  onPress,
}: {
  icon: ReactNode;
  label: string;
  danger?: boolean;
  onPress: () => void;
}) {
  return (
    <Pressable
      style={({ pressed, hovered }: any) => [
        styles.action,
        (pressed || hovered) && styles.actionActive,
      ]}
      onPress={onPress}
      accessibilityRole="button"
    >
      {icon}
      <Text style={[styles.actionLabel, danger && styles.danger]}>{label}</Text>
    </Pressable>
  );
}

const styles = StyleSheet.create({
  menu: { flexGrow: 0, flexShrink: 1 },
  quickRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    paddingHorizontal: 14,
    paddingBottom: 12,
  },
  quick: {
    width: 46,
    height: 46,
    borderRadius: 23,
    alignItems: 'center',
    justifyContent: 'center',
  },
  quickMine: { backgroundColor: colors.primarySoft },
  quickPressed: { transform: [{ scale: 1.2 }] },
  quickEmoji: { fontSize: 29, includeFontPadding: false },
  more: { backgroundColor: colors.surfaceRaised },
  preview: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
    marginHorizontal: 16,
    marginBottom: 6,
    padding: 12,
    borderRadius: 12,
    backgroundColor: colors.bg,
  },
  thumb: {
    width: 38,
    height: 38,
    borderRadius: 8,
    backgroundColor: colors.surfaceRaised,
  },
  videoThumb: { alignItems: 'center', justifyContent: 'center' },
  previewText: {
    flex: 1,
    color: colors.textMuted,
    fontSize: 14,
    lineHeight: 19,
  },
  action: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 16,
    minHeight: 52,
    paddingHorizontal: 22,
  },
  actionActive: { backgroundColor: colors.surfaceRaised },
  danger: { color: colors.danger },
  actionLabel: { flex: 1, color: colors.text, fontSize: 16 },
});
