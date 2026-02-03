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
import { useState, useEffect, useRef } from 'react';
import { useLocalSearchParams, useRouter } from 'expo-router';
import { DatabaseService } from '@/lib/database';
import { MediaService } from '@/lib/mediaService';
import { AdService } from '@/lib/adService';
import { SessionManager } from '@/lib/sessionManager';
import { supabase } from '@/lib/supabase';
import { Message, ChatRoom } from '@/types/database';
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

  useEffect(() => {
    initialize();
    return () => {
      if (channelRef.current) {
        channelRef.current.unsubscribe();
      }
    };
  }, [id]);

  const initialize = async () => {
    const sid = await SessionManager.getSessionId();
    setSessionId(sid);

    await AdService.initialize();

    const roomData = await DatabaseService.getChatRoomByCode(id);
    if (!roomData) {
      const { data } = await supabase
        .from('chat_rooms')
        .select('*')
        .eq('id', id)
        .maybeSingle();
      setRoom(data);
    } else {
      setRoom(roomData);
    }

    const msgs = await DatabaseService.getMessages(id);
    setMessages(msgs.reverse());
    setLoading(false);

    channelRef.current = DatabaseService.subscribeToMessages(id, (message) => {
      setMessages((prev) => [...prev, message]);
      AdService.incrementMessageCount();
      checkAdDisplay();
    });
  };

  const checkAdDisplay = async () => {
    const shouldShow = await AdService.shouldShowAd(id);
    if (shouldShow) {
      router.push(`/ad-modal?roomId=${id}`);
    }
  };

  const handleSend = async () => {
    if (!inputText.trim() || !room) return;

    setSending(true);
    await DatabaseService.sendMessage(room.id, inputText.trim());
    setInputText('');
    setSending(false);
  };

  const handleImagePick = async () => {
    const image = await MediaService.pickImage();
    if (image && room) {
      setSending(true);
      const url = await MediaService.uploadMedia(image.uri, 'image');
      if (url) {
        await DatabaseService.sendMessage(room.id, null, url, 'image');
      }
      setSending(false);
    }
  };

  const handleVideoPick = async () => {
    const video = await MediaService.pickVideo();
    if (video && room) {
      setSending(true);
      const url = await MediaService.uploadMedia(video.uri, 'video');
      if (url) {
        await DatabaseService.sendMessage(room.id, null, url, 'video');
      }
      setSending(false);
    }
  };

  const handleCamera = async () => {
    const photo = await MediaService.takePicture();
    if (photo && room) {
      setSending(true);
      const url = await MediaService.uploadMedia(photo.uri, 'image');
      if (url) {
        await DatabaseService.sendMessage(room.id, null, url, 'image');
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
        <Text style={[styles.messageTime, item.media_url && styles.mediaMessageTime]}>
          Expires in {hoursLeft}h
        </Text>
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
          <Text style={styles.headerTitle}>
            Room: {room?.room_code}
          </Text>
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
        contentContainerStyle={styles.messagesList}
        onContentSizeChange={() => flatListRef.current?.scrollToEnd()}
        onLayout={() => flatListRef.current?.scrollToEnd()}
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
  messagesList: {
    padding: 16,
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
});
