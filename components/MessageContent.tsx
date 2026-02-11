import { View, Text, TouchableOpacity, StyleSheet } from 'react-native';
import { Message } from '@/types/database';
import { MediaMessage } from './MediaMessage';

interface MessageContentProps {
  message: Message;
  isOwn: boolean;
  hoursLeft: number;
  groupedReactions?: Record<string, any[]>;
  onReactionSelect?: (messageId: string, emoji: string) => void;
  onMediaPress?: () => void;
  neutral?: boolean;
}

export function MessageContent({
  message,
  isOwn,
  hoursLeft,
  groupedReactions,
  onReactionSelect,
  onMediaPress,
  neutral = false,
}: MessageContentProps) {
  const messageStyle = neutral
    ? styles.neutralMessage
    : isOwn
    ? styles.ownMessage
    : styles.otherMessage;

  return (
    <View style={[styles.messageContainer, messageStyle]}>
      {message.reply_to && (
        <View style={styles.replyPreview}>
          <Text style={styles.replyText} numberOfLines={1}>
            {message.reply_to.content || 'Media message'}
          </Text>
        </View>
      )}
      {message.media_url && message.media_type && (
        <MediaMessage
          mediaUrl={message.media_url}
          mediaType={message.media_type}
          onPress={onMediaPress || (() => {})}
        />
      )}
      {message.content && (
        <Text
          style={[
            styles.messageText,
            neutral ? styles.neutralMessageText : isOwn ? styles.ownMessageText : styles.otherMessageText,
          ]}>
          {message.content}
        </Text>
      )}
      <View style={styles.messageFooter}>
        <Text style={[styles.messageTime, message.media_url && styles.mediaMessageTime]}>
          Expires in {hoursLeft}h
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
    maxWidth: '80%',
    padding: 12,
    borderRadius: 12,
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
  messageFooter: {
    flexDirection: 'row',
    alignItems: 'center',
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
});
