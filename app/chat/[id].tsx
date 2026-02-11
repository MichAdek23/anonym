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
import { SessionManager } from '@/lib/sessionManager';
import { LocalStorageService } from '@/lib/localStorageService';
import { supabase } from '@/lib/supabase';
import { Message, ChatRoom } from '@/types/database';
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
import { MediaPreview } from '@/components/MediaPreview';
import { ShareableMessage } from '@/components/ShareableMessage';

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
      onMoveShouldSetPanResponder: (_, gs) => {
        const isHorizontal = Math.abs(gs.dx) > Math.abs(gs.dy) && Math.abs(gs.dx) > 5;
        return isHorizontal;
      },
      onPanResponderGrant: () => {
        translateX.setOffset(0);
      },
      onPanResponderMove: (_, gs) => {
        if (isOwn && gs.dx < 0) {
          translateX.setValue(Math.max(gs.dx, -100));
        } else if (!isOwn && gs.dx > 0) {
          translateX.setValue(Math.min(gs.dx, 100));
        }
      },
      onPanResponderRelease: (_, gs) => {
        const threshold = 40;
        const shouldReply = Math.abs(gs.dx) > threshold;

        if (shouldReply) {
          onReply(item);
        }

        Animated.spring(translateX, {
          toValue: 0,
          useNativeDriver: true,
          tension: 100,
          friction: 10,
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

  const replyIconOpacity = translateX.interpolate({
    inputRange: isOwn ? [-100, -40, 0] : [0, 40, 100],
    outputRange: [1, 0.3, 0],
    extrapolate: 'clamp',
  });

  return (
    <View style={styles.messageRowContainer}>
      <ShareableMessage message={item} isOwn={isOwn} onReaction={onReaction}>
        <View style={styles.messageWrapper}>
          {!isOwn && (
            <Animated.View
              style={[
                styles.replyIconLeft,
                { opacity: replyIconOpacity },
              ]}>
              <ArrowLeft size={20} color="#4CAF50" />
            </Animated.View>
          )}
          <Animated.View
            {...panResponder.panHandlers}
            style={[
              styles.messageContent,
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
          {isOwn && (
            <Animated.View
              style={[
                styles.replyIconRight,
                { opacity: replyIconOpacity },
              ]}>
              <ArrowLeft size={20} color="#4CAF50" style={{ transform: [{ rotate: '180deg' }] }} />
            </Animated.View>
          )}
        </View>
      </ShareableMessage>
    </View>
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
  const [sessionId, setSessionId] = useState<string>('');
  const [viewerVisible, setViewerVisible] = useState(false);
  const [selectedMedia, setSelectedMedia] = useState<{
    url: string;
    type: 'image' | 'video';
  } | null>(null);
  const [replyingTo, setReplyingTo] = useState<Message | null>(null);
  const [reactionPickerVisible, setReactionPickerVisible] = useState(false);
  const [selectedMessageForReaction, setSelectedMessageForReaction] = useState<string | null>(null);
  const [previewVisible, setPreviewVisible] = useState(false);
  const [previewMedia, setPreviewMedia] = useState<{
    uri: string;
    type: 'image' | 'video';
  } | null>(null);
  const flatListRef = useRef<FlatList>(null);
  const channelRef = useRef<RealtimeChannel | null>(null);
  const reactionsChannelRef = useRef<RealtimeChannel | null>(null);
  const isOnline = useOnlineStatus();
  const [timeRemaining, setTimeRemaining] = useState<string>('');

  const initialize = useCallback(async () => {
    try {
      const sid = await SessionManager.getSessionId();
      setSessionId(sid);

      let roomToUse: ChatRoom | null = null;

      const roomData = await DatabaseService.getChatRoomByCode(id);
      if (!roomData) {
        const { data } = await supabase
          .from('chat_rooms')
          .select('*')
          .eq('id', id)
          .maybeSingle();

        if (data && data.expires_at && new Date(data.expires_at) < new Date()) {
          setLoading(false);
          Alert.alert('Room Expired', 'This room has expired and is no longer available.');
          router.back();
          return;
        }

        roomToUse = data;
        setRoom(data);
      } else {
        roomToUse = roomData;
        setRoom(roomData);
      }

      if (!roomToUse) {
        setLoading(false);
        Alert.alert('Room Not Found', 'This room does not exist.');
        router.back();
        return;
      }

      await SessionManager.saveLastVisitedRoom(roomToUse.id, roomToUse.room_code);
      await SessionManager.addActiveRoom(roomToUse.id);

      const cachedMessages = await LocalStorageService.getMessages(roomToUse.id);
      if (cachedMessages.length > 0) {
        const chronological = [...cachedMessages].sort(
          (a, b) => new Date(a.created_at).getTime() - new Date(b.created_at).getTime()
        );
        setMessages(chronological);
        setLoading(false);
      }

      const [msgs, allReactions] = await Promise.all([
        DatabaseService.getMessages(roomToUse.id),
        DatabaseService.getAllReactionsForRoom(roomToUse.id),
      ]);

      const chronological = [...msgs].sort(
        (a, b) => new Date(a.created_at).getTime() - new Date(b.created_at).getTime()
      );

      const messagesWithReactions = chronological.map((msg) => ({
        ...msg,
        reactions: allReactions[msg.id] || [],
      }));

      setMessages(messagesWithReactions);
      setLoading(false);

      channelRef.current = DatabaseService.subscribeToMessages(roomToUse.id, (message) => {
        setMessages((prev) => {
          const existingById = prev.findIndex((m) => m.id === message.id);
          if (existingById >= 0) {
            const updated = [...prev];
            updated[existingById] = { ...updated[existingById], ...message, pending: false };
            return updated;
          }

          const existingByPending = prev.findIndex(
            (m) =>
              m.pending &&
              m.session_id === message.session_id &&
              m.content === message.content &&
              m.media_url === message.media_url
          );

          if (existingByPending >= 0) {
            const updated = [...prev];
            updated[existingByPending] = { ...message, pending: false };
            return updated;
          }

          return [...prev, message];
        });
      });

      reactionsChannelRef.current = supabase
        .channel(`reactions:${roomToUse.id}`)
        .on(
          'postgres_changes',
          {
            event: '*',
            schema: 'public',
            table: 'message_reactions',
          },
          (payload: any) => {
            const reactionData = payload.new || payload.old;
            if (!reactionData?.message_id) return;

            DatabaseService.getReactions(reactionData.message_id).then((updatedReactions) => {
              setMessages((prev) =>
                prev.map((msg) =>
                  msg.id === reactionData.message_id
                    ? { ...msg, reactions: updatedReactions }
                    : msg
                )
              );
            });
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
    const calculateTimeRemaining = () => {
      if (!room?.expires_at) {
        setTimeRemaining('');
        return;
      }

      const now = new Date().getTime();
      const expiresAt = new Date(room.expires_at).getTime();
      const diff = expiresAt - now;

      if (diff <= 0) {
        setTimeRemaining('Expired');
        return;
      }

      const hours = Math.floor(diff / (1000 * 60 * 60));
      const minutes = Math.floor((diff % (1000 * 60 * 60)) / (1000 * 60));

      if (hours > 0) {
        setTimeRemaining(`${hours}h ${minutes}m`);
      } else {
        setTimeRemaining(`${minutes}m`);
      }
    };

    calculateTimeRemaining();
    const interval = setInterval(calculateTimeRemaining, 60000);

    return () => clearInterval(interval);
  }, [room?.expires_at]);

  const handleSend = async () => {
    if (!inputText.trim() || !room) return;

    const messageText = inputText.trim();
    const replyId = replyingTo && !replyingTo.pending ? replyingTo.id : null;
    const replyToMessage = replyingTo;

    setInputText('');
    setReplyingTo(null);

    const message = await DatabaseService.sendMessage(
      room.id,
      messageText,
      null,
      null,
      replyId
    );
    if (message) {
      if (replyToMessage) {
        message.reply_to = replyToMessage;
      }
      setMessages((prev) => {
        if (prev.some((m) => m.id === message.id)) return prev;
        return [...prev, message];
      });
    }
  };

  const handleMediaSend = async (
    uri: string,
    type: 'image' | 'video'
  ) => {
    if (!room) return;

    const url = await MediaService.uploadMedia(uri, type);
    if (url) {
      const message = await DatabaseService.sendMessage(room.id, null, url, type);
      if (message) {
        setMessages((prev) => {
          if (prev.some((m) => m.id === message.id)) return prev;
          return [...prev, message];
        });
      }
    }
  };

  const handleImagePick = async () => {
    const image = await MediaService.pickImage();
    if (image) {
      setPreviewMedia({ uri: image.uri, type: 'image' });
      setPreviewVisible(true);
    }
  };

  const handleVideoPick = async () => {
    const video = await MediaService.pickVideo();
    if (video) {
      setPreviewMedia({ uri: video.uri, type: 'video' });
      setPreviewVisible(true);
    }
  };

  const handleCamera = async () => {
    const photo = await MediaService.takePicture();
    if (photo) {
      setPreviewMedia({ uri: photo.uri, type: 'image' });
      setPreviewVisible(true);
    }
  };

  const handlePreviewSend = async (uri: string, caption?: string) => {
    if (!room || !previewMedia) return;

    const type = previewMedia.type;
    const replyId = replyingTo && !replyingTo.pending ? replyingTo.id : null;

    setPreviewVisible(false);
    setPreviewMedia(null);
    setReplyingTo(null);

    const mediaUrl = await MediaService.uploadMedia(uri, type);
    if (mediaUrl) {
      const message = await DatabaseService.sendMessage(
        room.id,
        caption || null,
        mediaUrl,
        type,
        replyId
      );
      if (message) {
        setMessages((prev) => {
          if (prev.some((m) => m.id === message.id)) return prev;
          return [...prev, message];
        });
      }
    }
  };

  const handlePreviewCancel = () => {
    setPreviewVisible(false);
    setPreviewMedia(null);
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
          {timeRemaining && (
            <Text
              style={[
                styles.headerSubtitle,
                timeRemaining.includes('h') ? {} : styles.headerSubtitleWarning,
              ]}>
              Expires in {timeRemaining}
            </Text>
          )}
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
          <TouchableOpacity onPress={handleCamera} style={styles.mediaButton}>
            <Camera size={24} color="#4CAF50" />
          </TouchableOpacity>
          <TouchableOpacity onPress={handleImagePick} style={styles.mediaButton}>
            <ImageIcon size={24} color="#4CAF50" />
          </TouchableOpacity>
          <TouchableOpacity onPress={handleVideoPick} style={styles.mediaButton}>
            <Video size={24} color="#4CAF50" />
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
          />
          <TouchableOpacity
            style={styles.sendButton}
            onPress={handleSend}
            disabled={!inputText.trim()}>
            <Send size={20} color="#fff" />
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

      {previewMedia && (
        <MediaPreview
          visible={previewVisible}
          uri={previewMedia.uri}
          type={previewMedia.type}
          onSend={handlePreviewSend}
          onCancel={handlePreviewCancel}
        />
      )}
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
  headerSubtitleWarning: {
    color: '#ff9800',
    fontWeight: '600',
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
  messageRowContainer: {
    marginBottom: 12,
  },
  messageWrapper: {
    position: 'relative',
    flexDirection: 'row',
    alignItems: 'center',
  },
  messageContent: {
    flex: 1,
  },
  ownMessageWrapper: {
    alignItems: 'flex-end',
  },
  otherMessageWrapper: {
    alignItems: 'flex-start',
  },
  replyIconLeft: {
    position: 'absolute',
    left: 0,
    top: '50%',
    marginTop: -10,
    zIndex: -1,
  },
  replyIconRight: {
    position: 'absolute',
    right: 0,
    top: '50%',
    marginTop: -10,
    zIndex: -1,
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
