import {
  View,
  Text,
  TextInput,
  TouchableOpacity,
  FlatList,
  StyleSheet,
  KeyboardAvoidingView,
  Platform,
  ActivityIndicator,
  Alert,
  Share,
  Animated,
  PanResponder,
} from 'react-native';
import { useState, useEffect, useRef, useCallback } from 'react';
import { useLocalSearchParams, useRouter } from 'expo-router';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { DatabaseService } from '@/lib/database';
import { MediaService } from '@/lib/mediaService';
import { MediaCacheService } from '@/lib/mediaCacheService';
import { SessionManager } from '@/lib/sessionManager';
import { supabase } from '@/lib/supabase';
import { Message, ChatRoom } from '@/types/database';
import { SyncManager } from '@/lib/syncManager';
import { useOnlineStatus } from '@/lib/offlineService';
import * as Clipboard from 'expo-clipboard';
import * as Linking from 'expo-linking';
import {
  Send,
  Image as ImageIcon,
  Video,
  Camera,
  Copy,
  ArrowLeft,
  Share2,
} from 'lucide-react-native';
import { RealtimeChannel } from '@supabase/supabase-js';
import { MediaMessage } from '@/components/MediaMessage';
import { MediaViewer } from '@/components/MediaViewer';
import { ReactionPicker } from '@/components/ReactionPicker';

interface MessageItemProps {
  item: Message;
  sessionId: string;
  onReply: (message: Message) => void;
  onReaction: (messageId: string) => void;
  onMediaPress: (url: string, type: 'image' | 'video') => void;
  onReactionSelect: (messageId: string, emoji: string) => void;
}

function MessageItem({
  item,
  sessionId,
  onReply,
  onReaction,
  onMediaPress,
  onReactionSelect,
}: MessageItemProps) {
  const isOwn = item.session_id === sessionId;
  const expiresIn = new Date(item.expires_at).getTime() - Date.now();
  const hoursLeft = Math.max(0, Math.floor(expiresIn / (1000 * 60 * 60)));

  const translateX = useRef(new Animated.Value(0)).current;

  const panResponder = useRef(
    PanResponder.create({
      onStartShouldSetPanResponder: () => false,
      onMoveShouldSetPanResponder: (_, gs) => Math.abs(gs.dx) > 10,
      onPanResponderMove: (_, gs) => {
        const dx = isOwn ? Math.min(0, gs.dx) : Math.max(0, gs.dx);
        translateX.setValue(dx);
      },
      onPanResponderRelease: (_, gs) => {
        if (Math.abs(gs.dx) > 50) {
          onReply(item);
        }
        Animated.spring(translateX, {
          toValue: 0,
          useNativeDriver: true,
        }).start();
      },
      onPanResponderTerminate: () => {
        Animated.spring(translateX, {
          toValue: 0,
          useNativeDriver: true,
        }).start();
      },
    })
  ).current;

  const groupedReactions = item.reactions?.reduce((acc, reaction) => {
    if (!acc[reaction.emoji]) {
      acc[reaction.emoji] = [];
    }
    acc[reaction.emoji].push(reaction);
    return acc;
  }, {} as Record<string, typeof item.reactions>);

  return (
    <TouchableOpacity
      activeOpacity={1}
      onLongPress={() => onReaction(item.id)}
      delayLongPress={500}>
      <Animated.View
        {...panResponder.panHandlers}
        style={[
          styles.messageWrapper,
          isOwn ? styles.ownMessageWrapper : styles.otherMessageWrapper,
          { transform: [{ translateX }] },
        ]}>
        <View
          style={[
            styles.messageContainer,
            isOwn ? styles.ownMessage : styles.otherMessage,
          ]}>
          {item.reply_to && (
            <View style={styles.replyPreview}>
              <Text style={styles.replyText} numberOfLines={1}>
                {item.reply_to.content || 'Media message'}
              </Text>
            </View>
          )}
          {item.media_url && item.media_type && (
            <MediaMessage
              mediaUrl={item.media_url}
              mediaType={item.media_type}
              onPress={() => onMediaPress(item.media_url!, item.media_type!)}
            />
          )}
          {item.content && (
            <Text
              style={[
                styles.messageText,
                isOwn ? styles.ownMessageText : styles.otherMessageText,
              ]}>
              {item.content}
            </Text>
          )}
          <View style={styles.messageFooter}>
            <Text style={[styles.messageTime, item.media_url && styles.mediaMessageTime]}>
              Expires in {hoursLeft}h
            </Text>
          </View>
          {groupedReactions && Object.keys(groupedReactions).length > 0 && (
            <View style={styles.reactionsContainer}>
              {Object.entries(groupedReactions).map(([emoji, reactions]) => (
                <TouchableOpacity
                  key={emoji}
                  style={styles.reactionBubble}
                  onPress={() => onReactionSelect(item.id, emoji)}>
                  <Text style={styles.reactionEmoji}>{emoji}</Text>
                  <Text style={styles.reactionCount}>{reactions.length}</Text>
                </TouchableOpacity>
              ))}
            </View>
          )}
        </View>
      </Animated.View>
    </TouchableOpacity>
  );
}

export default function ChatScreen() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const router = useRouter();
  const insets = useSafeAreaInsets();
  const [messages, setMessages] = useState<Message[]>([]);
  const [room, setRoom] = useState<ChatRoom | null>(null);
  const [inputText, setInputText] = useState('');
  const [loading, setLoading] = useState(true);
  const [sending, setSending] = useState(false);
  const [sessionId, setSessionId] = useState<string>('');
  const [viewerVisible, setViewerVisible] = useState(false);
  const [selectedMedia, setSelectedMedia] = useState<{
    url: string;
    type: 'image' | 'video';
  } | null>(null);
  const [replyingTo, setReplyingTo] = useState<Message | null>(null);
  const [reactionPickerVisible, setReactionPickerVisible] = useState(false);
  const [selectedMessageForReaction, setSelectedMessageForReaction] = useState<string | null>(null);
  const flatListRef = useRef<FlatList>(null);
  const channelRef = useRef<RealtimeChannel | null>(null);
  const reactionsChannelRef = useRef<RealtimeChannel | null>(null);
  const isOnline = useOnlineStatus();

  const initialize = useCallback(async () => {
    try {
      console.log('Initializing chat with ID:', id);

      const sid = await SessionManager.getSessionId();
      setSessionId(sid);

      MediaCacheService.clearExpiredCache();

      let roomToUse: ChatRoom | null = null;

      const roomData = await DatabaseService.getChatRoomByCode(id);
      if (!roomData) {
        console.log('Room not found by code, trying by ID:', id);
        const { data } = await supabase
          .from('chat_rooms')
          .select('*')
          .eq('id', id)
          .maybeSingle();
        console.log('Room fetched by ID:', data);
        roomToUse = data;
        setRoom(data);
      } else {
        console.log('Room fetched by code:', roomData);
        roomToUse = roomData;
        setRoom(roomData);
      }

      if (!roomToUse) {
        console.error('No room found for ID:', id);
        setLoading(false);
        return;
      }

      await SessionManager.saveLastVisitedRoom(roomToUse.id, roomToUse.room_code);

      console.log('Using room ID for messages:', roomToUse.id);
      const msgs = await DatabaseService.getMessages(roomToUse.id);
      console.log('Fetched messages:', msgs.length, msgs);
      const reversedMessages = msgs.reverse();

      const messagesWithReactions = await Promise.all(
        reversedMessages.map(async (msg) => ({
          ...msg,
          reactions: await DatabaseService.getReactions(msg.id),
        }))
      );

      console.log('Setting messages state:', messagesWithReactions);
      setMessages(messagesWithReactions);
      setLoading(false);

      channelRef.current = DatabaseService.subscribeToMessages(roomToUse.id, (message) => {
        console.log('Realtime message received:', message);
        setMessages((prev) => {
          const existingById = prev.findIndex((m) => m.id === message.id);
          if (existingById >= 0) {
            const updated = [...prev];
            updated[existingById] = { ...updated[existingById], ...message, pending: false };
            return updated;
          }

          const existingByContent = prev.findIndex(
            (m) =>
              m.pending &&
              m.session_id === message.session_id &&
              ((m.content && m.content === message.content) ||
                (m.media_url && m.media_type === message.media_type))
          );

          if (existingByContent >= 0) {
            const updated = [...prev];
            updated[existingByContent] = { ...message, pending: false };
            return updated;
          }

          return [...prev, message];
        });
      });

      reactionsChannelRef.current = supabase
        .channel('reactions')
        .on(
          'postgres_changes',
          {
            event: '*',
            schema: 'public',
            table: 'message_reactions',
          },
          async (payload: any) => {
            const reactionData = payload.new || payload.old;
            if (!reactionData?.message_id) return;

            const updatedReactions = await DatabaseService.getReactions(reactionData.message_id);
            setMessages((prev) =>
              prev.map((msg) =>
                msg.id === reactionData.message_id
                  ? { ...msg, reactions: updatedReactions }
                  : msg
              )
            );
          }
        )
        .subscribe();
    } catch (error) {
      console.error('Error initializing chat:', error);
      setLoading(false);
    }
  }, [id]);

  useEffect(() => {
    initialize();
    return () => {
      if (channelRef.current) {
        channelRef.current.unsubscribe();
      }
      if (reactionsChannelRef.current) {
        reactionsChannelRef.current.unsubscribe();
      }
    };
  }, [id, initialize]);

  useEffect(() => {
    console.log('Messages state updated:', messages.length, messages);
  }, [messages]);

  const handleSend = async () => {
    if (!inputText.trim() || !room) return;

    setSending(true);
    const replyId = replyingTo && !replyingTo.pending ? replyingTo.id : null;
    const message = await DatabaseService.sendMessage(
      room.id,
      inputText.trim(),
      null,
      null,
      replyId
    );
    console.log('Message sent, result:', message);
    if (message) {
      if (replyingTo) {
        message.reply_to = replyingTo;
      }
      setMessages((prev) => {
        if (prev.some((m) => m.id === message.id)) return prev;
        return [...prev, message];
      });
    }
    setInputText('');
    setReplyingTo(null);
    setSending(false);
  };

  const handleImagePick = async () => {
    const image = await MediaService.pickImage();
    if (image && room) {
      setSending(true);
      console.log('Uploading image:', image.uri);
      const url = await MediaService.uploadMedia(image.uri, 'image');
      console.log('Image uploaded:', url);
      if (url) {
        const message = await DatabaseService.sendMessage(room.id, null, url, 'image');
        console.log('Image message sent:', message);
        if (message) {
          setMessages((prev) => {
            if (prev.some((m) => m.id === message.id)) return prev;
            return [...prev, message];
          });
        }
      }
      setSending(false);
    }
  };

  const handleVideoPick = async () => {
    const video = await MediaService.pickVideo();
    if (video && room) {
      setSending(true);
      console.log('Uploading video:', video.uri);
      const url = await MediaService.uploadMedia(video.uri, 'video');
      console.log('Video uploaded:', url);
      if (url) {
        const message = await DatabaseService.sendMessage(room.id, null, url, 'video');
        console.log('Video message sent:', message);
        if (message) {
          setMessages((prev) => {
            if (prev.some((m) => m.id === message.id)) return prev;
            return [...prev, message];
          });
        }
      }
      setSending(false);
    }
  };

  const handleCamera = async () => {
    const photo = await MediaService.takePicture();
    if (photo && room) {
      setSending(true);
      console.log('Uploading photo:', photo.uri);
      const url = await MediaService.uploadMedia(photo.uri, 'image');
      console.log('Photo uploaded:', url);
      if (url) {
        const message = await DatabaseService.sendMessage(room.id, null, url, 'image');
        console.log('Photo message sent:', message);
        if (message) {
          setMessages((prev) => {
            if (prev.some((m) => m.id === message.id)) return prev;
            return [...prev, message];
          });
        }
      }
      setSending(false);
    }
  };

  const handleShareRoom = async () => {
    if (room) {
      const deepLink = Linking.createURL(`/chat/${room.room_code}`);
      const shareText = `Join my anonymous chat!\n\nRoom Code: ${room.room_code}\n\nOr tap this link: ${deepLink}`;
      try {
        await Share.share({
          message: shareText,
          url: deepLink,
        });
      } catch {
        try {
          await Clipboard.setStringAsync(shareText);
          Alert.alert('Copied!', 'Share link copied to clipboard');
        } catch {}
      }
    }
  };

  const copyRoomCode = async () => {
    if (room) {
      await Clipboard.setStringAsync(room.room_code);
      Alert.alert('Copied!', `Room code ${room.room_code} copied to clipboard`);
    }
  };

  const openMediaViewer = useCallback((url: string, type: 'image' | 'video') => {
    setSelectedMedia({ url, type });
    setViewerVisible(true);
  }, []);

  const closeMediaViewer = () => {
    setViewerVisible(false);
    setSelectedMedia(null);
  };

  const handleReply = useCallback((message: Message) => {
    setReplyingTo(message);
  }, []);

  const handleReaction = useCallback(async (emoji: string) => {
    if (!selectedMessageForReaction) return;

    const message = messages.find((m) => m.id === selectedMessageForReaction);
    if (!message) return;

    const existingReaction = message.reactions?.find(
      (r) => r.session_id === sessionId && r.emoji === emoji
    );

    if (existingReaction) {
      await DatabaseService.removeReaction(selectedMessageForReaction, emoji);
    } else {
      await DatabaseService.addReaction(selectedMessageForReaction, emoji);
    }

    const updatedReactions = await DatabaseService.getReactions(selectedMessageForReaction);
    setMessages((prev) =>
      prev.map((m) =>
        m.id === selectedMessageForReaction ? { ...m, reactions: updatedReactions } : m
      )
    );
  }, [selectedMessageForReaction, messages, sessionId]);

  const handleReactionSelect = useCallback((messageId: string, emoji: string) => {
    setSelectedMessageForReaction(messageId);
    handleReaction(emoji);
  }, [handleReaction]);

  const handleMessageReaction = useCallback((messageId: string) => {
    setSelectedMessageForReaction(messageId);
    setReactionPickerVisible(true);
  }, []);

  const renderMessage = ({ item }: { item: Message }) => {
    return (
      <MessageItem
        item={item}
        sessionId={sessionId}
        onReply={handleReply}
        onReaction={handleMessageReaction}
        onMediaPress={openMediaViewer}
        onReactionSelect={handleReactionSelect}
      />
    );
  };

  if (loading) {
    return (
      <View style={styles.loadingContainer}>
        <ActivityIndicator size="large" color="#4CAF50" />
      </View>
    );
  }

  return (
    <KeyboardAvoidingView
      style={styles.container}
      behavior={Platform.OS === 'ios' ? 'padding' : 'height'}
      keyboardVerticalOffset={0}>
      <View style={[styles.header, { paddingTop: Math.max(insets.top, 16) + 8 }]}>
        <TouchableOpacity onPress={() => router.back()} style={styles.backButton}>
          <ArrowLeft size={24} color="#fff" />
        </TouchableOpacity>
        <View style={styles.headerInfo}>
          <View style={styles.headerTitleRow}>
            <Text style={styles.headerTitle}>
              Room: {room?.room_code}
            </Text>
            {!isOnline && (
              <View style={styles.offlineBadge}>
                <Text style={styles.offlineText}>Offline</Text>
              </View>
            )}
          </View>
          <Text style={styles.headerSubtitle}>
            Messages expire in {room?.message_expiration_hours}h
          </Text>
        </View>
        <View style={styles.headerActions}>
          <TouchableOpacity onPress={copyRoomCode} style={styles.headerButton}>
            <Copy size={22} color="#4CAF50" />
          </TouchableOpacity>
          <TouchableOpacity onPress={handleShareRoom} style={styles.headerButton}>
            <Share2 size={22} color="#4CAF50" />
          </TouchableOpacity>
        </View>
      </View>

      <FlatList
        ref={flatListRef}
        data={messages}
        renderItem={renderMessage}
        keyExtractor={(item) => item.id}
        contentContainerStyle={messages.length === 0 ? styles.emptyList : styles.messagesList}
        showsVerticalScrollIndicator={false}
        onContentSizeChange={() => {
          if (messages.length > 0) {
            flatListRef.current?.scrollToEnd({ animated: false });
          }
        }}
        ListEmptyComponent={
          <View style={styles.emptyContainer}>
            <Text style={styles.emptyText}>No messages yet</Text>
            <Text style={styles.emptySubtext}>Send a message to start the conversation</Text>
          </View>
        }
      />

      <View style={[styles.inputContainer, { paddingBottom: Math.max(insets.bottom, 12) }]}>
        {replyingTo && (
          <View style={styles.replyingToContainer}>
            <View style={styles.replyingToContent}>
              <Text style={styles.replyingToLabel}>Replying to:</Text>
              <Text style={styles.replyingToText} numberOfLines={1}>
                {replyingTo.content || 'Media message'}
              </Text>
            </View>
            <TouchableOpacity onPress={() => setReplyingTo(null)}>
              <Text style={styles.cancelReply}>✕</Text>
            </TouchableOpacity>
          </View>
        )}
        <View style={styles.mediaButtons}>
          <TouchableOpacity onPress={handleCamera} style={styles.mediaButton} disabled={sending}>
            <Camera size={24} color={sending ? "#666" : "#4CAF50"} />
          </TouchableOpacity>
          <TouchableOpacity onPress={handleImagePick} style={styles.mediaButton} disabled={sending}>
            <ImageIcon size={24} color={sending ? "#666" : "#4CAF50"} />
          </TouchableOpacity>
          <TouchableOpacity onPress={handleVideoPick} style={styles.mediaButton} disabled={sending}>
            <Video size={24} color={sending ? "#666" : "#4CAF50"} />
          </TouchableOpacity>
        </View>
        <View style={styles.inputRow}>
          <TextInput
            style={styles.input}
            value={inputText}
            onChangeText={setInputText}
            placeholder="Type a message..."
            placeholderTextColor="#666"
            multiline
            editable={!sending}
          />
          <TouchableOpacity
            style={styles.sendButton}
            onPress={handleSend}
            disabled={sending || !inputText.trim()}>
            {sending ? (
              <ActivityIndicator color="#fff" size="small" />
            ) : (
              <Send size={20} color="#fff" />
            )}
          </TouchableOpacity>
        </View>
      </View>

      {selectedMedia && (
        <MediaViewer
          visible={viewerVisible}
          mediaUrl={selectedMedia.url}
          mediaType={selectedMedia.type}
          onClose={closeMediaViewer}
        />
      )}

      <ReactionPicker
        visible={reactionPickerVisible}
        onSelectReaction={handleReaction}
        onClose={() => setReactionPickerVisible(false)}
      />
    </KeyboardAvoidingView>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: '#0a0a0a',
  },
  loadingContainer: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
    backgroundColor: '#0a0a0a',
  },
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    padding: 16,
    backgroundColor: '#1a1a1a',
    borderBottomWidth: 1,
    borderBottomColor: '#333',
  },
  backButton: {
    marginRight: 12,
  },
  headerInfo: {
    flex: 1,
  },
  headerActions: {
    flexDirection: 'row',
    gap: 12,
  },
  headerButton: {
    padding: 4,
  },
  headerTitleRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
  },
  headerTitle: {
    fontSize: 18,
    fontWeight: '600',
    color: '#fff',
  },
  headerSubtitle: {
    fontSize: 12,
    color: '#888',
    marginTop: 2,
  },
  offlineBadge: {
    backgroundColor: '#ff9800',
    paddingHorizontal: 8,
    paddingVertical: 2,
    borderRadius: 12,
  },
  offlineText: {
    fontSize: 10,
    color: '#fff',
    fontWeight: '600',
  },
  messagesList: {
    padding: 16,
  },
  emptyList: {
    flexGrow: 1,
    padding: 16,
  },
  emptyContainer: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
    paddingVertical: 60,
  },
  emptyText: {
    color: '#fff',
    fontSize: 18,
    fontWeight: '600',
    marginBottom: 8,
  },
  emptySubtext: {
    color: '#888',
    fontSize: 14,
  },
  messageWrapper: {
    marginBottom: 12,
  },
  ownMessageWrapper: {
    alignItems: 'flex-end',
  },
  otherMessageWrapper: {
    alignItems: 'flex-start',
  },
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
  inputContainer: {
    backgroundColor: '#1a1a1a',
    borderTopWidth: 1,
    borderTopColor: '#333',
    padding: 12,
  },
  mediaButtons: {
    flexDirection: 'row',
    gap: 12,
    marginBottom: 8,
  },
  mediaButton: {
    padding: 8,
  },
  inputRow: {
    flexDirection: 'row',
    alignItems: 'flex-end',
    gap: 12,
  },
  input: {
    flex: 1,
    backgroundColor: '#0a0a0a',
    borderWidth: 1,
    borderColor: '#333',
    borderRadius: 20,
    paddingHorizontal: 16,
    paddingVertical: 10,
    fontSize: 16,
    color: '#fff',
    maxHeight: 100,
  },
  sendButton: {
    backgroundColor: '#4CAF50',
    width: 44,
    height: 44,
    borderRadius: 22,
    justifyContent: 'center',
    alignItems: 'center',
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
  replyingToContainer: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    backgroundColor: '#0a0a0a',
    padding: 12,
    borderTopWidth: 1,
    borderTopColor: '#333',
  },
  replyingToContent: {
    flex: 1,
  },
  replyingToLabel: {
    color: '#4CAF50',
    fontSize: 12,
    fontWeight: '600',
    marginBottom: 4,
  },
  replyingToText: {
    color: '#fff',
    fontSize: 14,
  },
  cancelReply: {
    color: '#fff',
    fontSize: 20,
    paddingHorizontal: 12,
  },
});
