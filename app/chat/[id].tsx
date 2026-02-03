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
} from 'react-native';
import { useState, useEffect, useRef, useCallback } from 'react';
import { useLocalSearchParams, useRouter } from 'expo-router';
import { DatabaseService } from '@/lib/database';
import { MediaService } from '@/lib/mediaService';
import { MediaCacheService } from '@/lib/mediaCacheService';
import { AdService } from '@/lib/adService';
import { SessionManager } from '@/lib/sessionManager';
import { supabase } from '@/lib/supabase';
import { Message, ChatRoom } from '@/types/database';
import { SyncManager } from '@/lib/syncManager';
import { useOnlineStatus } from '@/lib/offlineService';
import {
  Send,
  Image as ImageIcon,
  Video,
  Camera,
  Copy,
  ArrowLeft,
} from 'lucide-react-native';
import { RealtimeChannel } from '@supabase/supabase-js';
import { MediaMessage } from '@/components/MediaMessage';
import { MediaViewer } from '@/components/MediaViewer';

export default function ChatScreen() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const router = useRouter();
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
  const flatListRef = useRef<FlatList>(null);
  const channelRef = useRef<RealtimeChannel | null>(null);
  const isOnline = useOnlineStatus();

  const checkAdDisplay = useCallback(async () => {
    const shouldShow = await AdService.shouldShowAd(id);
    if (shouldShow) {
      router.push(`/ad-modal?roomId=${id}`);
    }
  }, [id, router]);

  const initialize = useCallback(async () => {
    try {
      console.log('Initializing chat with ID:', id);

      const sid = await SessionManager.getSessionId();
      setSessionId(sid);

      await AdService.initialize();
      MediaCacheService.clearExpiredCache();

      let roomToUse: ChatRoom | null = null;

      // First try to get room by code (if id looks like a room code)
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

      console.log('Using room ID for messages:', roomToUse.id);
      const msgs = await DatabaseService.getMessages(roomToUse.id);
      console.log('Fetched messages:', msgs.length, msgs);
      const reversedMessages = msgs.reverse();
      console.log('Setting messages state:', reversedMessages);
      setMessages(reversedMessages);
      setLoading(false);

      channelRef.current = DatabaseService.subscribeToMessages(roomToUse.id, (message) => {
        console.log('New message received:', message);
        setMessages((prev) => {
          const existingIndex = prev.findIndex(
            (m) => m.id === message.id ||
            (m.content === message.content &&
             m.session_id === message.session_id &&
             Math.abs(new Date(m.created_at).getTime() - new Date(message.created_at).getTime()) < 5000)
          );

          if (existingIndex >= 0) {
            const updated = [...prev];
            updated[existingIndex] = { ...message, pending: false };
            return updated;
          }

          return [...prev, message];
        });
        AdService.incrementMessageCount();
        checkAdDisplay();
      });
    } catch (error) {
      console.error('Error initializing chat:', error);
      setLoading(false);
    }
  }, [id, checkAdDisplay]);

  useEffect(() => {
    initialize();
    return () => {
      if (channelRef.current) {
        channelRef.current.unsubscribe();
      }
    };
  }, [id, initialize]);

  useEffect(() => {
    console.log('Messages state updated:', messages.length, messages);
  }, [messages]);

  const handleSend = async () => {
    if (!inputText.trim() || !room) return;

    setSending(true);
    const message = await DatabaseService.sendMessage(room.id, inputText.trim());
    console.log('Message sent, result:', message);
    if (message) {
      setMessages((prev) => [...prev, message]);
    }
    setInputText('');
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
          setMessages((prev) => [...prev, message]);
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
          setMessages((prev) => [...prev, message]);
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
          setMessages((prev) => [...prev, message]);
        }
      }
      setSending(false);
    }
  };

  const handleShareRoom = async () => {
    if (room) {
      await Share.share({
        message: `Join my anonymous chat! Room Code: ${room.room_code}`,
      });
    }
  };

  const copyRoomCode = () => {
    if (room) {
      Alert.alert('Copied', `Room code: ${room.room_code}`);
    }
  };

  const openMediaViewer = (url: string, type: 'image' | 'video') => {
    setSelectedMedia({ url, type });
    setViewerVisible(true);
  };

  const closeMediaViewer = () => {
    setViewerVisible(false);
    setSelectedMedia(null);
  };

  const renderMessage = ({ item }: { item: Message }) => {
    const isOwn = item.session_id === sessionId;
    const expiresIn = new Date(item.expires_at).getTime() - Date.now();
    const hoursLeft = Math.max(0, Math.floor(expiresIn / (1000 * 60 * 60)));

    console.log('Rendering message:', item.id, item.content, item.media_type);

    return (
      <View
        style={[
          styles.messageContainer,
          isOwn ? styles.ownMessage : styles.otherMessage,
        ]}>
        {item.media_url && item.media_type && (
          <MediaMessage
            mediaUrl={item.media_url}
            mediaType={item.media_type}
            onPress={() => openMediaViewer(item.media_url!, item.media_type!)}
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
          {item.pending && (
            <Text style={styles.pendingText}>Sending...</Text>
          )}
        </View>
      </View>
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
      behavior={Platform.OS === 'ios' ? 'padding' : undefined}
      keyboardVerticalOffset={Platform.OS === 'ios' ? 90 : 0}>
      <View style={styles.header}>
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
        <TouchableOpacity onPress={copyRoomCode}>
          <Copy size={24} color="#4CAF50" />
        </TouchableOpacity>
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

      <View style={styles.inputContainer}>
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
            showsVerticalScrollIndicator={false}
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
    paddingTop: 50,
  },
  backButton: {
    marginRight: 12,
  },
  headerInfo: {
    flex: 1,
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
  messageContainer: {
    maxWidth: '80%',
    marginBottom: 12,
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
  pendingText: {
    fontSize: 10,
    color: '#ff9800',
    fontStyle: 'italic',
    marginTop: 4,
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
});
