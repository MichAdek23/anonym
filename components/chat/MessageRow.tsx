import { memo, useEffect, useRef, useState } from 'react';
import {
  Animated,
  PanResponder,
  Platform,
  Pressable,
  StyleSheet,
  Text,
  View,
} from 'react-native';
import { Check, MoreHorizontal, Reply, SmilePlus } from 'lucide-react-native';
import { Message } from '@/types/chat';
import { ChatIdentity } from '@/lib/chatIdentity';
import { tapFeedback } from '@/lib/haptics';
import { colors } from '@/lib/theme';
import { describeMessage, MessageBubble } from './MessageBubble';

const REPLY_DISTANCE = 56;

export interface MessageRowActions {
  onReply: (message: Message) => void;
  onOpenActions: (message: Message, showEmojis?: boolean) => void;
  onToggleReaction: (messageId: string, emoji: string) => void;
  onMediaPress: (message: Message) => void;
  onReplyPress: (messageId: string) => void;
  onRetry: (message: Message) => void;
  onDiscard: (message: Message) => void;
}

interface MessageRowProps extends MessageRowActions {
  message: Message;
  replyTo?: Message;
  senderId: string;
  identity?: ChatIdentity;
  isFirst: boolean;
  isLast: boolean;
  isDesktop: boolean;
  maxMediaWidth: number;
  highlighted: boolean;
  /** Set while choosing messages to export. */
  selected?: boolean;
  onSelect: (messageId: string) => void;
}

export const MessageRow = memo(function MessageRow({
  message,
  replyTo,
  senderId,
  identity,
  isFirst,
  isLast,
  isDesktop,
  maxMediaWidth,
  highlighted,
  selected,
  onSelect,
  onReply,
  onOpenActions,
  onToggleReaction,
  onMediaPress,
  onReplyPress,
  onRetry,
  onDiscard,
}: MessageRowProps) {
  const isOwn = message.senderId === senderId;
  const canInteract = !message.pending && !message.failed;
  const [hovered, setHovered] = useState(false);
  const offset = useRef(new Animated.Value(0)).current;
  const highlight = useRef(new Animated.Value(0)).current;
  const lastTap = useRef(0);

  // The pan responder is created once, so it reads current props through this ref.
  const latest = useRef({ message, canInteract, onReply });
  latest.current = { message, canInteract, onReply };

  useEffect(() => {
    if (!highlighted) return;
    Animated.sequence([
      Animated.timing(highlight, {
        toValue: 1,
        duration: 180,
        useNativeDriver: true,
      }),
      Animated.delay(700),
      Animated.timing(highlight, {
        toValue: 0,
        duration: 450,
        useNativeDriver: true,
      }),
    ]).start();
  }, [highlighted, highlight]);

  const pan = useRef(
    PanResponder.create({
      onMoveShouldSetPanResponder: (_, g) =>
        latest.current.canInteract && g.dx > 12 && g.dx > Math.abs(g.dy) * 1.8,
      onPanResponderMove: (_, g) =>
        offset.setValue(Math.min(Math.max(0, g.dx), 84)),
      onPanResponderRelease: (_, g) => {
        if (g.dx > REPLY_DISTANCE) {
          tapFeedback();
          latest.current.onReply(latest.current.message);
        }
        Animated.spring(offset, {
          toValue: 0,
          useNativeDriver: true,
          friction: 9,
        }).start();
      },
      onPanResponderTerminate: () =>
        Animated.spring(offset, { toValue: 0, useNativeDriver: true }).start(),
    }),
  ).current;

  const handlePress = () => {
    const now = Date.now();
    if (now - lastTap.current < 280 && canInteract) {
      tapFeedback();
      onToggleReaction(message.id, '❤️');
      lastTap.current = 0;
    } else {
      lastTap.current = now;
    }
  };

  const openActions = () => {
    if (!canInteract) return;
    tapFeedback('medium');
    onOpenActions(message);
  };

  const webProps =
    Platform.OS === 'web'
      ? ({
          onContextMenu: (e: any) => {
            e.preventDefault();
            openActions();
          },
        } as object)
      : null;

  // Pressable's own hover events stop while the pointer is over the bubble inside.
  const hoverProps = isDesktop
    ? ({
        onMouseEnter: () => setHovered(true),
        onMouseLeave: () => setHovered(false),
      } as object)
    : null;

  const hoverActions = isDesktop && hovered && canInteract && (
    <View style={styles.hoverActions}>
      <HoverButton label="React" onPress={() => onOpenActions(message, true)}>
        <SmilePlus size={17} color={colors.textMuted} />
      </HoverButton>
      <HoverButton label="Reply" onPress={() => onReply(message)}>
        <Reply size={17} color={colors.textMuted} />
      </HoverButton>
      <HoverButton label="More actions" onPress={() => onOpenActions(message)}>
        <MoreHorizontal size={17} color={colors.textMuted} />
      </HoverButton>
    </View>
  );

  return (
    <View style={[styles.row, isLast && styles.rowLast]} {...hoverProps}>
      <Animated.View
        pointerEvents="none"
        style={[styles.highlight, { opacity: highlight }]}
      />

      <Animated.View
        pointerEvents="none"
        style={[
          styles.replyHint,
          {
            opacity: offset.interpolate({
              inputRange: [10, REPLY_DISTANCE],
              outputRange: [0, 1],
              extrapolate: 'clamp',
            }),
            transform: [
              {
                scale: offset.interpolate({
                  inputRange: [10, REPLY_DISTANCE],
                  outputRange: [0.6, 1],
                  extrapolate: 'clamp',
                }),
              },
            ],
          },
        ]}
      >
        <Reply size={18} color={colors.primary} />
      </Animated.View>

      <Animated.View
        {...(isDesktop ? {} : pan.panHandlers)}
        style={[
          styles.line,
          isOwn && styles.lineOwn,
          { transform: [{ translateX: offset }] },
        ]}
      >
        {identity && !isOwn && (
          <View style={styles.avatarSlot}>
            {isLast && (
              <View style={[styles.avatar, { borderColor: identity.color }]}>
                <Text style={styles.avatarText}>{identity.avatar}</Text>
              </View>
            )}
          </View>
        )}
        {isOwn && hoverActions}
        <Pressable
          style={[styles.bubbleWrap, isDesktop && styles.bubbleWrapDesktop]}
          onPress={handlePress}
          onLongPress={openActions}
          delayLongPress={300}
          accessibilityActions={[
            { name: 'activate', label: 'Message options' },
            { name: 'longpress', label: 'Message options' },
          ]}
          onAccessibilityAction={openActions}
          accessibilityHint="Hold for reactions, reply and share"
          {...webProps}
        >
          <MessageBubble
            message={message}
            replyTo={replyTo}
            isOwn={isOwn}
            senderId={senderId}
            sender={isFirst && !isOwn ? identity : undefined}
            isLast={isLast}
            maxMediaWidth={maxMediaWidth}
            onLongPress={openActions}
            onMediaPress={() => onMediaPress(message)}
            onReplyPress={onReplyPress}
            onToggleReaction={onToggleReaction}
            onRetry={onRetry}
            onDiscard={onDiscard}
          />
        </Pressable>
        {!isOwn && hoverActions}
      </Animated.View>
      {selected !== undefined && (
        <Pressable
          style={[styles.select, selected && styles.selectOn]}
          onPress={() => onSelect(message.id)}
          disabled={!canInteract}
          accessibilityRole="checkbox"
          accessibilityState={{ checked: selected }}
          accessibilityLabel={describeMessage(message)}
        >
          <View
            style={[
              styles.check,
              isOwn ? styles.checkLeft : styles.checkRight,
              selected && styles.checkOn,
            ]}
          >
            {selected && (
              <Check size={15} color={colors.onPrimary} strokeWidth={3} />
            )}
          </View>
        </Pressable>
      )}
    </View>
  );
});

function HoverButton({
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
      onPress={onPress}
      accessibilityRole="button"
      accessibilityLabel={label}
      style={({ hovered }: any) => [
        styles.hoverButton,
        hovered && styles.hoverButtonActive,
      ]}
    >
      {children}
    </Pressable>
  );
}

const styles = StyleSheet.create({
  row: { paddingHorizontal: 12, paddingVertical: 1.5, cursor: 'auto' as any },
  rowLast: { paddingBottom: 9 },
  highlight: {
    ...StyleSheet.absoluteFillObject,
    backgroundColor: 'rgba(76, 175, 80, 0.22)',
  },
  replyHint: {
    position: 'absolute',
    left: 14,
    top: 0,
    bottom: 0,
    justifyContent: 'center',
  },
  line: { flexDirection: 'row', alignItems: 'flex-end', gap: 8 },
  lineOwn: { justifyContent: 'flex-end' },
  bubbleWrap: { maxWidth: '80%', cursor: 'auto' as any },
  bubbleWrapDesktop: { maxWidth: '66%' },
  avatarSlot: { width: 30 },
  avatar: {
    width: 30,
    height: 30,
    borderRadius: 15,
    borderWidth: 1.5,
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: colors.surface,
  },
  avatarText: { fontSize: 15, includeFontPadding: false },
  select: {
    ...StyleSheet.absoluteFillObject,
    justifyContent: 'center',
    cursor: 'pointer' as any,
  },
  selectOn: { backgroundColor: 'rgba(76, 175, 80, 0.14)' },
  check: {
    position: 'absolute',
    width: 24,
    height: 24,
    borderRadius: 12,
    borderWidth: 2,
    borderColor: colors.textMuted,
    backgroundColor: colors.bg,
    alignItems: 'center',
    justifyContent: 'center',
  },
  checkLeft: { left: 14 },
  checkRight: { right: 14 },
  checkOn: { backgroundColor: colors.primary, borderColor: colors.primary },
  hoverActions: {
    flexDirection: 'row',
    alignSelf: 'center',
    backgroundColor: colors.surface,
    borderRadius: 16,
    borderWidth: 1,
    borderColor: colors.border,
    padding: 2,
  },
  hoverButton: {
    width: 30,
    height: 28,
    borderRadius: 14,
    alignItems: 'center',
    justifyContent: 'center',
  },
  hoverButtonActive: { backgroundColor: colors.surfaceRaised },
});
