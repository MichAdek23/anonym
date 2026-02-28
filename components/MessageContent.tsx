import { View, Text, TouchableOpacity, StyleSheet, ActivityIndicator, useWindowDimensions } from 'react-native';
import { useState } from 'react';
import { Message } from '@/types/database';
import { MediaMessage } from './MediaMessage';

const TRUNCATE_LIMIT = 200;

interface MessageContentProps {
  message: Message;
  isOwn: boolean;
  groupedReactions?: Record<string, any[]>;
  onReactionSelect?: (messageId: string, emoji: string) => void;
  onMediaPress?: () => void;
  neutral?: boolean;
  onMediaLoaded?: () => void;
  onReplyPress?: (messageId: string) => void;
}

function formatTime(dateString: string): string {
  const date = new Date(dateString);
  let hours = date.getHours();
  const minutes = date.getMinutes();
  const ampm = hours >= 12 ? 'pm' : 'am';
  hours = hours % 12;
  hours = hours ? hours : 12;
  const minutesStr = minutes < 10 ? '0' + minutes : minutes;
  return `${hours}:${minutesStr}${ampm}`;
}

export function MessageContent({
  message,
  isOwn,
  groupedReactions,
  onReactionSelect,
  onMediaPress,
  neutral = false,
  onMediaLoaded,
  onReplyPress,
}: MessageContentProps) {
  const [expanded, setExpanded] = useState(false);
  const { width: windowWidth } = useWindowDimensions();
  const isDesktop = windowWidth >= 768;

  const messageStyle = neutral
    ? styles.neutralMessage
    : isOwn
    ? styles.ownMessage
    : styles.otherMessage;

  const isPending = message.pending;
  const isUploading = (message as any).uploading === true;
  const uploadFailed = (message as any).uploadFailed === true;

  const isLong = (message.content?.length ?? 0) > TRUNCATE_LIMIT;
  const displayContent =
    isLong && !expanded
      ? message.content!.slice(0, TRUNCATE_LIMIT).trimEnd() + '...'
      : message.content;

  return (
    <View style={[
      styles.messageContainer,
      messageStyle,
      isPending && styles.pendingMessage,
      isDesktop && { maxWidth: 420 },
    ]}>
      {message.reply_to && (
        <TouchableOpacity
          style={styles.replyPreview}
          onPress={() => message.reply_to?.id && onReplyPress?.(message.reply_to.id)}
          activeOpacity={0.7}>
          <Text style={styles.replyLabel}>Reply</Text>
          <Text style={styles.replyText} numberOfLines={2}>
            {message.reply_to.content || 'Media message'}
          </Text>
        </TouchableOpacity>
      )}
      {message.media_url && message.media_type && (
        <View>
          <MediaMessage
            mediaUrl={message.media_url}
            mediaType={message.media_type}
            onPress={onMediaPress || (() => {})}
            onMediaLoaded={onMediaLoaded}
          />
          {isUploading && (
            <View style={styles.uploadingOverlay}>
              <ActivityIndicator size="large" color="#fff" />
              <Text style={styles.uploadingText}>Uploading...</Text>
            </View>
          )}
          {uploadFailed && (
            <View style={styles.uploadingOverlay}>
              <Text style={styles.uploadingText}>Upload failed</Text>
            </View>
          )}
        </View>
      )}
      {message.content && (
        <View>
          <Text
            style={[
              styles.messageText,
              neutral ? styles.neutralMessageText : isOwn ? styles.ownMessageText : styles.otherMessageText,
            ]}>
            {displayContent}
          </Text>
          {isLong && (
            <TouchableOpacity onPress={() => setExpanded((prev) => !prev)} activeOpacity={0.7}>
              <Text style={[styles.readMoreText, isOwn ? styles.readMoreOwn : styles.readMoreOther]}>
                {expanded ? 'Read less' : 'Read more'}
              </Text>
            </TouchableOpacity>
          )}
        </View>
      )}
      <View style={styles.messageFooter}>
        <Text style={[styles.messageTime, message.media_url && styles.mediaMessageTime]}>
          {isPending ? 'Sending...' : formatTime(message.created_at)}
        </Text>
      </View>
      {groupedReactions && Object.keys(groupedReactions).length > 0 && (
        <View style={styles.reactionsContainer}>
          {Object.entries(groupedReactions).map(([emoji, reactions]) => (
            <TouchableOpacity
              key={emoji}
              style={styles.reactionBubble}
              onPress={() => onReactionSelect?.(message.id, emoji)}>
              <Text style={styles.reactionEmoji}>{emoji}</Text>
              <Text style={styles.reactionCount}>{reactions.length}</Text>
            </TouchableOpacity>
          ))}
        </View>
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  messageContainer: {
    maxWidth: '85%',
    padding: 12,
    borderRadius: 12,
    minWidth: 100,
  },
  ownMessage: {
    alignSelf: 'flex-end',
    backgroundColor: '#4CAF50',
  },
  otherMessage: {
    alignSelf: 'flex-start',
    backgroundColor: '#1a1a1a',
  },
  neutralMessage: {
    alignSelf: 'flex-start',
    backgroundColor: '#2a2a2a',
    maxWidth: '100%',
  },
  pendingMessage: {
    opacity: 0.7,
  },
  messageText: {
    fontSize: 16,
    lineHeight: 22,
  },
  ownMessageText: {
    color: '#fff',
  },
  otherMessageText: {
    color: '#fff',
  },
  neutralMessageText: {
    color: '#fff',
  },
  readMoreText: {
    fontSize: 13,
    fontWeight: '600',
    marginTop: 4,
  },
  readMoreOwn: {
    color: 'rgba(255,255,255,0.75)',
  },
  readMoreOther: {
    color: '#4CAF50',
  },
  messageFooter: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'flex-end',
    gap: 8,
  },
  messageTime: {
    fontSize: 10,
    color: '#ccc',
    marginTop: 4,
  },
  mediaMessageTime: {
    marginTop: 8,
  },
  replyPreview: {
    backgroundColor: 'rgba(255, 255, 255, 0.1)',
    padding: 8,
    borderLeftWidth: 3,
    borderLeftColor: '#fff',
    borderRadius: 4,
    marginBottom: 8,
  },
  replyLabel: {
    color: '#4CAF50',
    fontSize: 11,
    fontWeight: '700',
    marginBottom: 2,
    textTransform: 'uppercase',
    letterSpacing: 0.5,
  },
  replyText: {
    color: '#fff',
    fontSize: 12,
    opacity: 0.8,
  },
  reactionsContainer: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 4,
    marginTop: 8,
  },
  reactionBubble: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: 'rgba(255, 255, 255, 0.1)',
    paddingHorizontal: 8,
    paddingVertical: 4,
    borderRadius: 12,
    gap: 4,
  },
  reactionEmoji: {
    fontSize: 14,
    includeFontPadding: false,
    textAlignVertical: 'center',
  },
  reactionCount: {
    fontSize: 10,
    color: '#fff',
    fontWeight: '600',
  },
  uploadingOverlay: {
    position: 'absolute',
    top: 0,
    left: 0,
    right: 0,
    bottom: 0,
    backgroundColor: 'rgba(0, 0, 0, 0.6)',
    justifyContent: 'center',
    alignItems: 'center',
    borderRadius: 8,
  },
  uploadingText: {
    color: '#fff',
    fontSize: 14,
    marginTop: 8,
    fontWeight: '600',
  },
});
