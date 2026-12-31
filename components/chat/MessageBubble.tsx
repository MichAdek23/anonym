import { ReactNode, useMemo, useState } from 'react';
import {
  ActivityIndicator,
  Linking,
  Pressable,
  StyleSheet,
  Text,
  TouchableOpacity,
  View,
} from 'react-native';
import {
  AlertCircle,
  Check,
  Clock3,
  RotateCw,
  Trash2,
} from 'lucide-react-native';
import { Message } from '@/types/chat';
import { VoiceNote } from './VoiceNote';
import { MediaMessage } from '@/components/MediaMessage';
import { ChatIdentity } from '@/lib/chatIdentity';
import { formatClock } from '@/lib/dateUtils';
import { countJumboEmoji } from '@/lib/emoji';
import { colors } from '@/lib/theme';

const TRUNCATE_LIMIT = 500;
const URL_PATTERN = /(https?:\/\/[^\s<>"']+[^\s<>"'.,!?;:)\]])/g;

function renderWithLinks(text: string): ReactNode {
  return text.split(URL_PATTERN).map((part, i) =>
    i % 2 === 1 ? (
      <Text
        key={i}
        style={styles.link}
        accessibilityRole="link"
        onPress={() => Linking.openURL(part).catch(() => {})}
      >
        {part}
      </Text>
    ) : (
      part
    ),
  );
}

export function describeMessage(message: Message): string {
  if (message.content) return message.content;
  if (message.media?.kind === 'audio') return 'Voice note';
  return message.media?.kind === 'video'
    ? 'Video'
    : message.media?.sticker
      ? 'Sticker'
      : message.media?.file?.mime === 'image/gif'
        ? 'GIF'
        : 'Photo';
}

interface MessageBubbleProps {
  message: Message;
  /** The message this one answers, when it is still around. */
  replyTo?: Message;
  isOwn: boolean;
  senderId?: string;
  /** Sender label shown above the first bubble of a group. */
  sender?: ChatIdentity;
  /** Whether this bubble ends a run of messages from the same sender. */
  isLast?: boolean;
  maxMediaWidth: number;
  /** Shows long messages whole, for exported pictures. */
  full?: boolean;
  onLongPress?: () => void;
  onMediaPress?: () => void;
  onMediaLoaded?: () => void;
  onReplyPress?: (messageId: string) => void;
  onToggleReaction?: (messageId: string, emoji: string) => void;
  onRetry?: (message: Message) => void;
  onDiscard?: (message: Message) => void;
}

export function MessageBubble({
  message,
  replyTo,
  isOwn,
  senderId,
  sender,
  isLast = true,
  maxMediaWidth,
  full,
  onLongPress,
  onMediaPress,
  onMediaLoaded,
  onReplyPress,
  onToggleReaction,
  onRetry,
  onDiscard,
}: MessageBubbleProps) {
  const [expanded, setExpanded] = useState(false);

  const content = message.content ?? '';
  const voice = message.media?.kind === 'audio' ? message.media : null;
  const hasMedia = !!message.media && !voice;
  const jumbo = hasMedia || replyTo ? 0 : countJumboEmoji(message.content);
  const isLong = !full && content.length > TRUNCATE_LIMIT;
  const isSticker = !!message.media?.sticker;
  const text =
    isLong && !expanded
      ? `${content.slice(0, TRUNCATE_LIMIT).trimEnd()}…`
      : content;
  const timeOnMedia = hasMedia && !content;

  const reactions = useMemo(() => {
    const groups = new Map<string, { count: number; mine: boolean }>();
    for (const r of message.reactions) {
      const group = groups.get(r.emoji) ?? { count: 0, mine: false };
      group.count += 1;
      group.mine = group.mine || r.senderId === senderId;
      groups.set(r.emoji, group);
    }
    return [...groups];
  }, [message.reactions, senderId]);

  const meta = (
    <View style={[styles.meta, timeOnMedia && styles.metaOnMedia]}>
      <Text
        style={[
          styles.time,
          isOwn && styles.timeOwn,
          timeOnMedia && styles.timeOnMedia,
        ]}
      >
        {formatClock(message.createdAt)}
      </Text>
      {isOwn &&
        !message.failed &&
        (message.pending ? (
          <Clock3
            size={11}
            color={timeOnMedia ? '#fff' : colors.ownBubbleMeta}
          />
        ) : (
          <Check
            size={13}
            color={timeOnMedia ? '#fff' : colors.ownBubbleMeta}
          />
        ))}
    </View>
  );

  return (
    <View style={isOwn ? styles.alignEnd : styles.alignStart}>
      <View
        style={[
          styles.bubble,
          isOwn ? styles.ownBubble : styles.otherBubble,
          hasMedia && styles.mediaBubble,
          isLast && (isOwn ? styles.ownTail : styles.otherTail),
          (jumbo > 0 || isSticker) && styles.jumboBubble,
        ]}
      >
        {sender && (
          <Text
            style={[
              styles.sender,
              { color: sender.color },
              hasMedia && styles.senderOnMedia,
            ]}
            numberOfLines={1}
          >
            {sender.name}
          </Text>
        )}

        {replyTo && (
          <TouchableOpacity
            style={[styles.quote, isOwn && styles.quoteOwn]}
            onPress={() => onReplyPress?.(replyTo.id)}
            onLongPress={onLongPress}
            delayLongPress={300}
            activeOpacity={0.7}
            accessibilityRole="button"
            accessibilityLabel={`Replying to: ${describeMessage(replyTo)}. Go to message`}
          >
            <Text style={styles.quoteText} numberOfLines={2}>
              {describeMessage(replyTo)}
            </Text>
          </TouchableOpacity>
        )}

        {voice && (
          <VoiceNote
            media={voice}
            isOwn={isOwn}
            onLongPress={onLongPress}
            onLoaded={onMediaLoaded}
          />
        )}

        {message.media && hasMedia && (
          <View>
            <MediaMessage
              media={message.media}
              maxWidth={isSticker ? 150 : maxMediaWidth}
              onPress={onMediaPress}
              onLongPress={onLongPress}
              onMediaLoaded={onMediaLoaded}
            />
            {message.progress !== undefined && (
              <View style={styles.mediaOverlay}>
                <ActivityIndicator color="#fff" />
                <Text style={styles.mediaOverlayText}>
                  Sending… {Math.round(message.progress * 100)}%
                </Text>
              </View>
            )}
            {timeOnMedia && meta}
          </View>
        )}

        {!!content && (
          <View style={hasMedia && styles.caption}>
            <Text
              style={[
                styles.text,
                jumbo > 0 && (jumbo === 1 ? styles.jumboOne : styles.jumbo),
              ]}
            >
              {jumbo > 0 ? text : renderWithLinks(text)}
            </Text>
            {isLong && (
              <TouchableOpacity
                onPress={() => setExpanded((v) => !v)}
                hitSlop={8}
              >
                <Text style={[styles.readMore, isOwn && styles.readMoreOwn]}>
                  {expanded ? 'Show less' : 'Read more'}
                </Text>
              </TouchableOpacity>
            )}
          </View>
        )}

        {!timeOnMedia && meta}
      </View>

      {message.failed && (
        <View style={styles.failedRow}>
          <AlertCircle size={14} color={colors.danger} />
          <Text style={styles.failedText}>Not sent</Text>
          <Pressable
            style={styles.failedButton}
            onPress={() => onRetry?.(message)}
            hitSlop={6}
            accessibilityRole="button"
          >
            <RotateCw size={13} color={colors.text} />
            <Text style={styles.failedButtonText}>Retry</Text>
          </Pressable>
          <Pressable
            style={styles.failedButton}
            onPress={() => onDiscard?.(message)}
            hitSlop={6}
            accessibilityRole="button"
          >
            <Trash2 size={13} color={colors.text} />
            <Text style={styles.failedButtonText}>Delete</Text>
          </Pressable>
        </View>
      )}

      {reactions.length > 0 && (
        <View style={[styles.reactions, isOwn && styles.reactionsOwn]}>
          {reactions.map(([emoji, { count, mine }]) => (
            <Pressable
              key={emoji}
              style={[styles.reaction, mine && styles.reactionMine]}
              onPress={() => onToggleReaction?.(message.id, emoji)}
              hitSlop={{ top: 6, bottom: 6 }}
              accessibilityRole="button"
              accessibilityState={{ selected: mine }}
              accessibilityLabel={`${emoji}, ${count}. ${mine ? 'Remove your reaction' : 'Add this reaction'}`}
            >
              <Text style={styles.reactionEmoji}>{emoji}</Text>
              {count > 1 && (
                <Text
                  style={[
                    styles.reactionCount,
                    mine && styles.reactionCountMine,
                  ]}
                >
                  {count}
                </Text>
              )}
            </Pressable>
          ))}
        </View>
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  alignStart: { alignItems: 'flex-start', maxWidth: '100%' },
  alignEnd: { alignItems: 'flex-end', maxWidth: '100%' },
  bubble: {
    borderRadius: 18,
    paddingHorizontal: 13,
    paddingTop: 8,
    paddingBottom: 6,
    maxWidth: '100%',
  },
  ownBubble: { backgroundColor: colors.ownBubble },
  otherBubble: { backgroundColor: colors.surfaceRaised },
  ownTail: { borderBottomRightRadius: 5 },
  otherTail: { borderBottomLeftRadius: 5 },
  mediaBubble: {
    padding: 4,
    paddingHorizontal: 4,
    paddingTop: 4,
    paddingBottom: 4,
  },
  jumboBubble: {
    backgroundColor: 'transparent',
    paddingHorizontal: 2,
    paddingTop: 0,
  },
  sender: { fontSize: 13, fontWeight: '700', marginBottom: 2 },
  senderOnMedia: { paddingHorizontal: 8, paddingTop: 4, marginBottom: 5 },
  quote: {
    backgroundColor: 'rgba(255, 255, 255, 0.07)',
    borderLeftWidth: 3,
    borderLeftColor: colors.primary,
    borderRadius: 8,
    paddingHorizontal: 10,
    paddingVertical: 7,
    marginTop: 2,
    marginBottom: 6,
  },
  quoteOwn: {
    backgroundColor: 'rgba(0, 0, 0, 0.2)',
    borderLeftColor: '#8fe0a1',
  },
  quoteText: { color: '#d8e0d9', fontSize: 13, lineHeight: 18 },
  text: { color: colors.text, fontSize: 16, lineHeight: 22 },
  link: { color: '#8fc7ff', textDecorationLine: 'underline' },
  jumbo: { fontSize: 40, lineHeight: 50 },
  jumboOne: { fontSize: 52, lineHeight: 62 },
  caption: { paddingHorizontal: 9, paddingTop: 7 },
  readMore: { color: '#7fd18a', fontSize: 14, fontWeight: '600', marginTop: 4 },
  readMoreOwn: { color: '#b7f0c2' },
  meta: {
    flexDirection: 'row',
    alignItems: 'center',
    alignSelf: 'flex-end',
    gap: 4,
    marginTop: 2,
    paddingRight: 2,
  },
  metaOnMedia: {
    position: 'absolute',
    right: 7,
    bottom: 7,
    backgroundColor: 'rgba(0, 0, 0, 0.6)',
    borderRadius: 10,
    paddingHorizontal: 7,
    paddingVertical: 3,
  },
  time: { fontSize: 11, color: colors.textMuted },
  timeOwn: { color: colors.ownBubbleMeta },
  timeOnMedia: { color: '#fff' },
  mediaOverlay: {
    ...StyleSheet.absoluteFillObject,
    backgroundColor: 'rgba(0, 0, 0, 0.5)',
    borderRadius: 14,
    alignItems: 'center',
    justifyContent: 'center',
    gap: 8,
  },
  mediaOverlayText: { color: '#fff', fontSize: 13, fontWeight: '600' },
  failedRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    marginTop: 6,
  },
  failedText: {
    color: colors.danger,
    fontSize: 13,
    fontWeight: '600',
    marginRight: 4,
  },
  failedButton: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 5,
    backgroundColor: colors.surfaceRaised,
    paddingHorizontal: 11,
    paddingVertical: 7,
    borderRadius: 14,
  },
  failedButtonText: { color: colors.text, fontSize: 13, fontWeight: '600' },
  reactions: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 4,
    marginTop: -5,
    paddingHorizontal: 8,
  },
  reactionsOwn: { justifyContent: 'flex-end' },
  reaction: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
    minHeight: 28,
    paddingHorizontal: 8,
    borderRadius: 14,
    backgroundColor: '#2c322d',
    borderWidth: 1.5,
    borderColor: colors.bg,
  },
  reactionMine: { backgroundColor: '#1c3d24', borderColor: colors.primary },
  reactionEmoji: { fontSize: 15, includeFontPadding: false },
  reactionCount: { color: colors.textMuted, fontSize: 12, fontWeight: '700' },
  reactionCountMine: { color: '#a9e8b4' },
});
