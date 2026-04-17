import { View, Text, TouchableOpacity, StyleSheet, ActivityIndicator, useWindowDimensions } from 'react-native';
import { useState } from 'react';
import { Message } from '@/types/database';
import { MediaMessage } from './MediaMessage';
import { LinearGradient } from 'expo-linear-gradient';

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

  const isPending = message.pending;
  const isUploading = (message as any).uploading === true;
  const uploadFailed = (message as any).uploadFailed === true;

  const isLong = (message.content?.length ?? 0) > TRUNCATE_LIMIT;
  const displayContent =
    isLong && !expanded
      ? message.content!.slice(0, TRUNCATE_LIMIT).trimEnd() + '...'
      : message.content;

  const renderBubble = (content: React.ReactNode) => {
    if (neutral) {
      return <View style={[styles.messageContainer, styles.neutralMessage, isDesktop && { maxWidth: 420 }]}>{content}</View>;
    }

    const gradientColors = isOwn 
      ? ['#4CAF50', '#388E3C'] // Green
      : ['#262626', '#171717']; // Dark Neutral

    return (
      <LinearGradient
        colors={gradientColors as any}
        start={{ x: 0, y: 0 }}
        end={{ x: 1, y: 1 }}
        style={[
          styles.messageContainer,
          isOwn ? styles.ownMessage : styles.otherMessage,
          isPending && styles.pendingMessage,
          isDesktop && { maxWidth: 420 },
        ]}
      >
        {content}
      </LinearGradient>
    );
  };

  return (
    <View style={isOwn ? { alignItems: 'flex-end' } : { alignItems: 'flex-start' }}>
      {renderBubble(
        <>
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
        </>
      )}
      {groupedReactions && Object.keys(groupedReactions).length > 0 && (
        <View style={[styles.reactionsContainer, isOwn && { justifyContent: 'flex-end' }]}>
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
    borderRadius: 20,
    minWidth: 80,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.1,
    shadowRadius: 4,
    elevation: 3,
  },
  ownMessage: {
    borderBottomRightRadius: 4,
  },
  otherMessage: {
    borderBottomLeftRadius: 4,
  },
  neutralMessage: {
    backgroundColor: '#262626',
    maxWidth: '100%',
    borderRadius: 12,
  },
  pendingMessage: {
    opacity: 0.7,
  },
  messageText: {
    fontSize: 16,
    lineHeight: 24,
    color: '#fff',
    letterSpacing: -0.2,
  },
  ownMessageText: {
    fontWeight: '400',
  },
  otherMessageText: {
    fontWeight: '400',
  },
  neutralMessageText: {
    fontWeight: '400',
  },
  readMoreText: {
    fontSize: 13,
    fontWeight: '600',
    marginTop: 6,
  },
  readMoreOwn: {
    color: 'rgba(255,255,255,0.85)',
    textDecorationLine: 'underline',
  },
  readMoreOther: {
    color: '#6366f1',
  },
  messageFooter: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'flex-end',
    marginTop: 4,
  },
  messageTime: {
    fontSize: 10,
    color: 'rgba(255, 255, 255, 0.5)',
    fontWeight: '500',
  },
  mediaMessageTime: {
    marginTop: 8,
  },
  replyPreview: {
    backgroundColor: 'rgba(255, 255, 255, 0.1)',
    padding: 10,
    borderLeftWidth: 3,
    borderLeftColor: '#fff',
    borderRadius: 8,
    marginBottom: 10,
  },
  replyLabel: {
    color: 'rgba(255, 255, 255, 0.9)',
    fontSize: 11,
    fontWeight: '800',
    marginBottom: 2,
    textTransform: 'uppercase',
    letterSpacing: 0.8,
  },
  replyText: {
    color: 'rgba(255, 255, 255, 0.7)',
    fontSize: 12,
    lineHeight: 16,
  },
  reactionsContainer: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 4,
    marginTop: -8,
    paddingHorizontal: 8,
    zIndex: 10,
  },
  reactionBubble: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: '#333',
    paddingHorizontal: 10,
    paddingVertical: 5,
    borderRadius: 15,
    gap: 4,
    borderWidth: 1,
    borderColor: '#444',
  },
  reactionEmoji: {
    fontSize: 14,
  },
  reactionCount: {
    fontSize: 11,
    color: '#fff',
    fontWeight: '700',
  },
  uploadingOverlay: {
    position: 'absolute',
    top: 0,
    left: 0,
    right: 0,
    bottom: 0,
    backgroundColor: 'rgba(0, 0, 0, 0.7)',
    justifyContent: 'center',
    alignItems: 'center',
    borderRadius: 12,
  },
  uploadingText: {
    color: '#fff',
    fontSize: 13,
    marginTop: 8,
    fontWeight: '700',
  },
});
