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
  Alert as NativeAlert,
  Animated,
  PanResponder,
  ImageBackground,
  Keyboard,
  useWindowDimensions,
} from 'react-native';
import { useState, useEffect, useRef, useCallback } from 'react';
import { useLocalSearchParams, useRouter } from 'expo-router';
import { parseUTCDate } from '@/lib/dateUtils';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { BlurView } from 'expo-blur';
const WebBlur = ({ children, style }: { children: React.ReactNode; style?: any }) =>
  Platform.OS === 'web' ? (
    <View
      style={[
        style,
        // @ts-ignore - web-only CSS property
        { backdropFilter: 'blur(20px)', WebkitBackdropFilter: 'blur(20px)', backgroundColor: 'rgba(10,10,10,0.7)' },
      ]}>
      {children}
    </View>
  ) : (
    <BlurView intensity={80} style={style}>
      {children}
    </BlurView>
  );
import { DatabaseService } from '@/lib/database';
import { MediaService } from '@/lib/mediaService';
import { SessionManager } from '@/lib/sessionManager';
import { LocalStorageService } from '@/lib/localStorageService';
import { SubscriptionService } from '@/lib/subscriptionService';
import { LastViewedService } from '@/lib/lastViewedService';
import { supabase } from '@/lib/supabase';
import { Message, ChatRoom } from '@/types/database';
import { useOnlineStatus, OfflineService } from '@/lib/offlineService';
import * as Clipboard from 'expo-clipboard';
import * as Linking from 'expo-linking';
import { useScreenshotProtection } from '@/hooks/useScreenshotProtection';
import * as ImageManipulator from 'expo-image-manipulator';
import { getRoomKey, storeRoomKey, encryptMessage, buildShareUrl, deriveKeyFromCode, decryptMessages } from '@/lib/encryption';
import {
  Send,
  Image as ImageIcon,
  Video,
  Camera,
  Copy,
  ArrowLeft,
  ChevronDown,
  QrCode,
  Lock,
  LockOpen,
  Share2,
} from 'lucide-react-native';
import { RealtimeChannel } from '@supabase/supabase-js';
import { MediaMessage } from '@/components/MediaMessage';
import { MediaViewer } from '@/components/MediaViewer';
import { ReactionPicker } from '@/components/ReactionPicker';
import { MediaPreview } from '@/components/MediaPreview';
import { ShareableMessage, ShareableMessageHandle } from '@/components/ShareableMessage';
import { MessageContent } from '@/components/MessageContent';
import { StickerPicker } from '@/components/StickerPicker';
import { GifPicker } from '@/components/GifPicker';
import { InlineCameraView } from '@/components/InlineCameraView';
import { MediaEditor } from '@/components/MediaEditor';
import { PhoneGallery } from '@/components/PhoneGallery';
import { QRCodeModal } from '@/components/QRCodeModal';
import { AdSidebar, ChatAdMessage, AD_INSERT_INTERVAL } from '@/components/WebAdBanner';

// Replace this with your actual domain once you set it up
// Example: https://anonym.chat
const DEEP_LINK_DOMAIN = 'https://manonym.buzz';

interface MessageItemProps {
  item: Message;
  sessionId: string;
  onReply: (message: Message) => void;
  onReaction: (messageId: string) => void;
  onMediaPress: (url: string, type: 'image' | 'video') => void;
  onReactionSelect: (messageId: string, emoji: string) => void;
  onReplyPress: (messageId: string) => void;
  highlighted: boolean;
}

function MessageItem({
  item,
  sessionId,
  onReply,
  onReaction,
  onMediaPress,
  onReactionSelect,
  onReplyPress,
  highlighted,
}: MessageItemProps) {
  const isOwn = item.session_id === sessionId;
  const shareRef = useRef<ShareableMessageHandle>(null);

  const highlightAnim = useRef(new Animated.Value(0)).current;

  useEffect(() => {
    if (highlighted) {
      Animated.sequence([
        Animated.timing(highlightAnim, { toValue: 1, duration: 200, useNativeDriver: false }),
        Animated.delay(500),
        Animated.timing(highlightAnim, { toValue: 0, duration: 400, useNativeDriver: false }),
      ]).start();
    }
  }, [highlighted]);

  const highlightColor = highlightAnim.interpolate({
    inputRange: [0, 1],
    outputRange: ['transparent', 'rgba(76, 175, 80, 0.25)'],
  });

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
        translateX.setValue(Math.max(-100, Math.min(100, gs.dx)));
      },
      onPanResponderRelease: (_, gs) => {
        const threshold = 40;
        const isReplyDirection = isOwn ? gs.dx < -threshold : gs.dx > threshold;
        const isShareDirection = isOwn ? gs.dx > threshold : gs.dx < -threshold;

        if (isReplyDirection) {
          onReply(item);
        } else if (isShareDirection) {
          shareRef.current?.triggerShare();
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

  const shareIconOpacity = translateX.interpolate({
    inputRange: isOwn ? [0, 40, 100] : [-100, -40, 0],
    outputRange: isOwn ? [0, 0.3, 1] : [1, 0.3, 0],
    extrapolate: 'clamp',
  });

  return (
    <Animated.View style={[styles.messageRowContainer, { backgroundColor: highlightColor }]}>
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
        {isOwn && (
          <Animated.View
            style={[
              styles.shareIconLeft,
              { opacity: shareIconOpacity },
            ]}>
            <Share2 size={18} color="#4CAF50" />
          </Animated.View>
        )}
        <Animated.View
          {...panResponder.panHandlers}
          style={[
            styles.messageContent,
            isOwn ? styles.ownMessageWrapper : styles.otherMessageWrapper,
            { transform: [{ translateX }] },
          ]}>
          <ShareableMessage
            ref={shareRef}
            message={item}
            isOwn={isOwn}
            onReaction={onReaction}
            groupedReactions={groupedReactions}
            onReactionSelect={onReactionSelect}
            onMediaPress={() => onMediaPress(item.media_url!, item.media_type!)}>
            <MessageContent
              message={item}
              isOwn={isOwn}
              groupedReactions={groupedReactions}
              onReactionSelect={onReactionSelect}
              onMediaPress={() => onMediaPress(item.media_url!, item.media_type!)}
              onReplyPress={onReplyPress}
            />
          </ShareableMessage>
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
        {!isOwn && (
          <Animated.View
            style={[
              styles.shareIconRight,
              { opacity: shareIconOpacity },
            ]}>
            <Share2 size={18} color="#4CAF50" />
          </Animated.View>
        )}
      </View>
    </Animated.View>
  );
}

export default function ChatScreen() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const router = useRouter();
  const insets = useSafeAreaInsets();
  const { width: windowWidth } = useWindowDimensions();
  const isDesktop = windowWidth >= 768;
  const [messages, setMessages] = useState<Message[]>([]);
  const [room, setRoom] = useState<ChatRoom | null>(null);
  const [inputText, setInputText] = useState('');
  const [loading, setLoading] = useState(true);
  const [sessionId, setSessionId] = useState<string>('');
  const [viewerVisible, setViewerVisible] = useState(false);
  const [selectedMedia, setSelectedMedia] = useState<{
    url: string;
    type: 'image' | 'video';
    initialIndex: number;
  } | null>(null);
  const [replyingTo, setReplyingTo] = useState<Message | null>(null);
  const [reactionPickerVisible, setReactionPickerVisible] = useState(false);
  const [selectedMessageForReaction, setSelectedMessageForReaction] = useState<string | null>(null);
  const [previewVisible, setPreviewVisible] = useState(false);
  const [previewMedia, setPreviewMedia] = useState<{
    uri: string;
    type: 'image' | 'video';
  } | null>(null);
  const [stickerPickerVisible, setStickerPickerVisible] = useState(false);
  const [gifPickerVisible, setGifPickerVisible] = useState(false);
  const [showScrollToBottom, setShowScrollToBottom] = useState(false);
  const [highlightedMessageId, setHighlightedMessageId] = useState<string | null>(null);

  const [inlineCameraVisible, setInlineCameraVisible] = useState(false);
  const [showMediaTooltip, setShowMediaTooltip] = useState(false);
  const [mediaEditorVisible, setMediaEditorVisible] = useState(false);
  const [editorMedia, setEditorMedia] = useState<{ uri: string; type: 'image' | 'video' } | null>(null);
  const [phoneGalleryVisible, setPhoneGalleryVisible] = useState(false);
  const [qrModalVisible, setQrModalVisible] = useState(false);
  const [isPremium, setIsPremium] = useState(false);
  const [isDmRoom, setIsDmRoom] = useState(false);
  const [roomKey, setRoomKey] = useState<string | null>(null);
  const [toast, setToast] = useState<{ title: string; message?: string } | null>(null);
  const toastTimeout = useRef<ReturnType<typeof setTimeout> | null>(null);
  const flatListRef = useRef<FlatList>(null);
  const channelRef = useRef<RealtimeChannel | null>(null);
  const reactionsChannelRef = useRef<RealtimeChannel | null>(null);
  const isOnline = useOnlineStatus();
  const [timeRemaining, setTimeRemaining] = useState<string>('');
  const lastClipboardCheck = useRef<string>('');

  const showToast = useCallback((title: string, message?: string) => {
    if (Platform.OS === 'web') {
      setToast({ title, message });
      if (toastTimeout.current) clearTimeout(toastTimeout.current);
      toastTimeout.current = setTimeout(() => setToast(null), 3000);
    } else {
      NativeAlert.alert(title, message);
    }
  }, []);


  const subscribeToRealtime = useCallback((roomId: string) => {
    if (channelRef.current) {
      channelRef.current.unsubscribe();
    }
    if (reactionsChannelRef.current) {
      reactionsChannelRef.current.unsubscribe();
    }

    channelRef.current = DatabaseService.subscribeToMessages(roomId, (message) => {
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
      .channel(`reactions:${roomId}`)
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
  }, []);

  const initialize = useCallback(async () => {
    try {
      const online = OfflineService.getIsOnline();
      const sid = await SessionManager.getSessionId();
      setSessionId(sid);

      let roomToUse: ChatRoom | null = null;

      const cachedRoom = await LocalStorageService.getRoom(id);
      if (cachedRoom) {
        roomToUse = cachedRoom;
        setRoom(cachedRoom);
      } else if (online) {
        const roomByCode = await DatabaseService.getChatRoomByCode(id);
        if (roomByCode) {
          roomToUse = roomByCode;
          setRoom(roomByCode);
        } else {
          const { data } = await supabase
            .from('chat_rooms')
            .select('*')
            .eq('id', id)
            .maybeSingle();

          if (data && data.expires_at && parseUTCDate(data.expires_at) < new Date()) {
            setLoading(false);
            router.replace('/');
            return;
          }

          if (data) {
            await LocalStorageService.saveRoom(data);
          }
          roomToUse = data;
          setRoom(data);
        }
      } else {
        setLoading(false);
        showToast(
          'Room Not Available Offline',
          'You need to be online to access this room for the first time.'
        );
        router.back();
        return;
      }

      if (!roomToUse) {
        setLoading(false);
        router.replace('/');
        return;
      }

      if (roomToUse.room_type === 'dm') {
        setIsDmRoom(true);
        let allowed = false;
        if (roomToUse.creator_session_id === sid) {
          allowed = true;
        }
        if (roomToUse.dm_link_id) {
          const { data: dmLink } = await supabase
            .from('dm_links')
            .select('creator_session_id, link_code')
            .eq('id', roomToUse.dm_link_id)
            .maybeSingle();
          if (dmLink && dmLink.creator_session_id === sid) {
            allowed = true;
          }
          if (!await getRoomKey(roomToUse.id)) {
            if (roomToUse.encryption_key) {
              await storeRoomKey(roomToUse.id, roomToUse.encryption_key);
            } else if (dmLink?.link_code) {
              const derivedKey = await deriveKeyFromCode(dmLink.link_code);
              await storeRoomKey(roomToUse.id, derivedKey);
            }
          }
        }
        if (!allowed) {
          setLoading(false);
          router.replace('/');
          return;
        }
      }

      await SessionManager.addRecentRoom(roomToUse.id, roomToUse.room_code);
      await SessionManager.addActiveRoom(roomToUse.id);

      let storedKey = await getRoomKey(roomToUse.id);
      if (!storedKey && roomToUse.encryption_key) {
        storedKey = roomToUse.encryption_key;
        await storeRoomKey(roomToUse.id, storedKey);
      }
      if (!storedKey) {
        storedKey = await deriveKeyFromCode(roomToUse.room_code);
        await storeRoomKey(roomToUse.id, storedKey);
      }
      setRoomKey(storedKey);

      const cachedMessages = await LocalStorageService.getMessages(roomToUse.id);
      if (cachedMessages.length > 0) {
        await decryptMessages(cachedMessages, roomToUse.id);
        const chronological = [...cachedMessages].sort(
          (a, b) => new Date(a.created_at).getTime() - new Date(b.created_at).getTime()
        );
        setMessages(chronological);
        setLoading(false);
      }

      if (online) {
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
        subscribeToRealtime(roomToUse.id);
      }

      setLoading(false);
    } catch (error) {
      console.error('Error initializing chat:', error);
      setLoading(false);
    }
  }, [id, subscribeToRealtime]);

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
    if (!isOnline || !room) return;
    const reconnect = async () => {
      try {
        const [msgs, allReactions] = await Promise.all([
          DatabaseService.getMessages(room.id),
          DatabaseService.getAllReactionsForRoom(room.id),
        ]);
        const chronological = [...msgs].sort(
          (a, b) => new Date(a.created_at).getTime() - new Date(b.created_at).getTime()
        );
        const messagesWithReactions = chronological.map((msg) => ({
          ...msg,
          reactions: allReactions[msg.id] || [],
        }));
        setMessages(messagesWithReactions);
        subscribeToRealtime(room.id);
      } catch (error) {
        console.error('Error reconnecting:', error);
      }
    };
    reconnect();
  }, [isOnline, room?.id]);

  useScreenshotProtection();

  useEffect(() => {
    SubscriptionService.hasActiveSubscription().then(setIsPremium);
  }, []);

  useEffect(() => {
    const keyboardShowListener = Keyboard.addListener(
      Platform.OS === 'ios' ? 'keyboardWillShow' : 'keyboardDidShow',
      () => {
        setTimeout(() => {
          flatListRef.current?.scrollToEnd({ animated: true });
        }, 100);
      }
    );

    return () => {
      keyboardShowListener.remove();
    };
  }, []);

  useEffect(() => {
    const calculateTimeRemaining = () => {
      if (!room?.expires_at) {
        setTimeRemaining('');
        return;
      }

      const now = new Date().getTime();
      const expiresAt = parseUTCDate(room.expires_at).getTime();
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

  useEffect(() => {
    if (!room || messages.length === 0) return;

    const updateLastViewed = async () => {
      const latestMessage = messages[messages.length - 1];
      if (latestMessage && !latestMessage.pending) {
        await LastViewedService.updateLastViewed(room.id, latestMessage.id);
      }
    };

    const timeoutId = setTimeout(updateLastViewed, 1000);

    return () => {
      clearTimeout(timeoutId);
      updateLastViewed();
    };
  }, [messages, room]);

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

      setTimeout(() => {
        flatListRef.current?.scrollToEnd({ animated: true });
      }, 100);
    }
  };

  const handleImagePick = async () => {
    const image = await MediaService.pickImage();
    if (image) {
      setEditorMedia({ uri: image.uri, type: 'image' });
      setMediaEditorVisible(true);
    }
  };

  const handleVideoPick = async () => {
    const video = await MediaService.pickVideo();
    if (video) {
      setEditorMedia({ uri: video.uri, type: 'video' });
      setMediaEditorVisible(true);
    }
  };

  const handleCamera = async () => {
    const photo = await MediaService.takePicture();
    if (photo) {
      setPreviewMedia({ uri: photo.uri, type: 'image' });
      setPreviewVisible(true);
    }
  };

  const handleVideoRecord = async () => {
    const video = await MediaService.recordVideo();
    if (video) {
      setPreviewMedia({ uri: video.uri, type: 'video' });
      setPreviewVisible(true);
    }
  };

  const handleStickerSelect = async (sticker: string) => {
    if (!room) return;

    const replyId = replyingTo && !replyingTo.pending ? replyingTo.id : null;
    const replyToMessage = replyingTo;
    setReplyingTo(null);

    const message = await DatabaseService.sendMessage(
      room.id,
      sticker,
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

      setTimeout(() => {
        flatListRef.current?.scrollToEnd({ animated: true });
      }, 100);
    }
  };

  const handleGifSelect = async (gifUrl: string) => {
    if (!room) return;

    const replyId = replyingTo && !replyingTo.pending ? replyingTo.id : null;
    const replyToMessage = replyingTo;
    setReplyingTo(null);

    const message = await DatabaseService.sendMessage(
      room.id,
      '',
      gifUrl,
      'image',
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

      setTimeout(() => {
        flatListRef.current?.scrollToEnd({ animated: true });
      }, 100);
    }
  };

  const handlePreviewSend = async (uri: string, caption?: string) => {
    if (!room || !previewMedia) return;

    const type = previewMedia.type;
    const replyId = replyingTo && !replyingTo.pending ? replyingTo.id : null;
    const replyToMessage = replyingTo;

    setPreviewVisible(false);
    setPreviewMedia(null);
    setReplyingTo(null);

    const tempId = `temp-${Date.now()}`;
    const tempMessage: Message = {
      id: tempId,
      room_id: room.id,
      content: caption || null,
      media_url: uri,
      media_type: type,
      session_id: sessionId,
      created_at: new Date().toISOString(),
      expires_at: room.expires_at || new Date(Date.now() + 24 * 60 * 60 * 1000).toISOString(),
      reply_to_id: replyId,
      pending: true,
      uploading: true,
      reply_to: replyToMessage || undefined,
    } as Message;

    setMessages((prev) => {
      if (prev.some((m) => m.id === tempMessage.id)) return prev;
      return [...prev, tempMessage];
    });

    setTimeout(() => {
      flatListRef.current?.scrollToEnd({ animated: true });
    }, 100);

    try {
      let processedUri = uri;

      if (uri.startsWith('data:image')) {
        const manipulatedImage = await ImageManipulator.manipulateAsync(
          uri,
          [],
          { compress: 0.8, format: ImageManipulator.SaveFormat.JPEG }
        );
        processedUri = manipulatedImage.uri;
      }

      const mediaUrl = await MediaService.uploadMedia(processedUri, type);

      if (mediaUrl) {
        const message = await DatabaseService.sendMessage(
          room.id,
          caption || null,
          mediaUrl,
          type,
          replyId
        );

        if (message) {
          if (replyToMessage) {
            message.reply_to = replyToMessage;
          }

          setMessages((prev) =>
            prev.map((m) =>
              m.id === tempId ? { ...message, uploading: false } : m
            )
          );
        }
      } else {
        setMessages((prev) =>
          prev.map((m) =>
            m.id === tempId ? { ...m, uploadFailed: true, uploading: false } : m
          )
        );
      }
    } catch (error) {
      console.error('Media upload failed:', error);
      setMessages((prev) =>
        prev.map((m) =>
          m.id === tempId ? { ...m, uploadFailed: true, uploading: false } : m
        )
      );
    }
  };

  const handlePreviewCancel = () => {
    setPreviewVisible(false);
    setPreviewMedia(null);
  };

  const copyRoomCode = async () => {
    if (room) {
      const key = await getRoomKey(room.id);
      const baseUrl = `${DEEP_LINK_DOMAIN}/join/${room.room_code}`;
      const shareUrl = key ? buildShareUrl(baseUrl, key) : baseUrl;
      await Clipboard.setStringAsync(shareUrl);
      showToast('Copied!', 'Encrypted invite link copied to clipboard');
    }
  };

  const openMediaViewer = useCallback((url: string, type: 'image' | 'video') => {
    const allMediaMessages = messages.filter((msg) => msg.media_url && msg.media_type);
    const initialIndex = allMediaMessages.findIndex((msg) => msg.media_url === url);
    setSelectedMedia({ url, type, initialIndex: Math.max(0, initialIndex) });
    setViewerVisible(true);
  }, [messages]);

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

  const handleScroll = useCallback((event: any) => {
    const { contentOffset, contentSize, layoutMeasurement } = event.nativeEvent;
    const distanceFromBottom = contentSize.height - layoutMeasurement.height - contentOffset.y;
    setShowScrollToBottom(distanceFromBottom > 100);
  }, []);

  const scrollToBottom = useCallback(() => {
    flatListRef.current?.scrollToEnd({ animated: true });
    setShowScrollToBottom(false);
  }, []);

  const handleReplyPress = useCallback((messageId: string) => {
    const index = messages.findIndex((m) => m.id === messageId);
    if (index === -1) return;
    try {
      flatListRef.current?.scrollToIndex({ index, animated: true, viewPosition: 0.5 });
    } catch {
      flatListRef.current?.scrollToOffset({ offset: 0, animated: true });
    }
    setHighlightedMessageId(messageId);
    setTimeout(() => setHighlightedMessageId(null), 1500);
  }, [messages]);

  const checkClipboardForMedia = useCallback(async () => {
    try {
      if (Platform.OS === 'web') return;

      const hasImage = await Clipboard.hasImageAsync();

      if (hasImage) {
        const imageData = await Clipboard.getImageAsync({ format: 'png' });

        if (imageData && imageData.data) {
          const currentImageData = imageData.data.substring(0, 50);

          if (lastClipboardCheck.current === currentImageData) {
            return;
          }

          lastClipboardCheck.current = currentImageData;

          const base64Image = `data:image/png;base64,${imageData.data}`;

          setPreviewMedia({ uri: base64Image, type: 'image' });
          setPreviewVisible(true);
        }
      }
    } catch (error) {
      console.log('Error checking clipboard:', error);
    }
  }, []);

  const handleInputFocus = useCallback(() => {
    checkClipboardForMedia();
  }, [checkClipboardForMedia]);

  type FeedItem = (Message & { _type?: 'message' }) | { _type: 'ad'; id: string };

  const feedData: FeedItem[] = (() => {
    if (!isPremium && !isDesktop && Platform.OS === 'web' && messages.length >= AD_INSERT_INTERVAL) {
      const result: FeedItem[] = [];
      let adCount = 0;
      for (let i = 0; i < messages.length; i++) {
        result.push({ ...messages[i], _type: 'message' });
        if ((i + 1) % AD_INSERT_INTERVAL === 0 && i < messages.length - 1) {
          result.push({ _type: 'ad', id: `ad-${adCount++}` });
        }
      }
      return result;
    }
    return messages.map((m) => ({ ...m, _type: 'message' as const }));
  })();

  const renderFeedItem = ({ item }: { item: FeedItem }) => {
    if (item._type === 'ad') {
      return <ChatAdMessage />;
    }
    const msg = item as Message;
    return (
      <MessageItem
        item={msg}
        sessionId={sessionId}
        onReply={handleReply}
        onReaction={handleMessageReaction}
        onMediaPress={openMediaViewer}
        onReactionSelect={handleReactionSelect}
        onReplyPress={handleReplyPress}
        highlighted={highlightedMessageId === msg.id}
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
    <View style={[styles.desktopOuter, isDesktop && styles.desktopOuterActive]}>
    {!isPremium && <AdSidebar side="left" adSlot="LEFT_SIDEBAR_SLOT" />}
    {!isPremium && <AdSidebar side="right" adSlot="RIGHT_SIDEBAR_SLOT" />}
    <KeyboardAvoidingView
      style={[styles.container, isDesktop && styles.containerDesktop]}
      behavior={Platform.OS === 'ios' ? 'padding' : 'height'}
      keyboardVerticalOffset={Platform.OS === 'ios' ? 0 : 0}>
      <View style={[styles.header, { paddingTop: Math.max(insets.top, 16) + 8 }, isDesktop && styles.headerDesktop]}>
        <TouchableOpacity onPress={() => router.back()} style={styles.backButton}>
          <ArrowLeft size={24} color="#fff" />
        </TouchableOpacity>
        <View style={styles.headerInfo}>
          <View style={styles.headerTitleRow}>
            <Text style={styles.headerTitle}>
              {isDmRoom ? 'Private DM' : `Room: ${room?.room_code}`}
            </Text>
            {!isOnline && (
              <View style={styles.offlineBadge}>
                <Text style={styles.offlineText}>Offline</Text>
              </View>
            )}
          </View>
          <View style={styles.headerSubRow}>
            {roomKey ? (
              <View style={styles.encryptedBadge}>
                <Lock size={10} color="#4CAF50" />
                <Text style={styles.encryptedText}>Encrypted</Text>
              </View>
            ) : (
              <View style={styles.unencryptedBadge}>
                <LockOpen size={10} color="#ff9800" />
                <Text style={styles.unencryptedText}>Not encrypted</Text>
              </View>
            )}
            {timeRemaining ? (
              <Text
                style={[
                  styles.headerSubtitle,
                  timeRemaining.includes('h') ? {} : styles.headerSubtitleWarning,
                ]}>
                {timeRemaining}
              </Text>
            ) : null}
          </View>
        </View>
        {!isDmRoom && (
          <View style={styles.headerActions}>
            <TouchableOpacity onPress={copyRoomCode} style={styles.headerButton}>
              <Copy size={22} color="#4CAF50" />
            </TouchableOpacity>
            <TouchableOpacity onPress={() => setQrModalVisible(true)} style={styles.headerButton}>
              <QrCode size={22} color="#4CAF50" />
            </TouchableOpacity>
          </View>
        )}
      </View>

      {!isOnline && (
        <View style={styles.offlineBanner}>
          <Text style={styles.offlineBannerText}>
            You're offline. Viewing cached messages. New messages will be sent when you reconnect.
          </Text>
        </View>
      )}

      <FlatList
        ref={flatListRef}
        data={feedData}
        renderItem={renderFeedItem}
        keyExtractor={(item) => item.id}
        contentContainerStyle={messages.length === 0 ? styles.emptyList : styles.messagesList}
        showsVerticalScrollIndicator={false}
        keyboardShouldPersistTaps="handled"
        keyboardDismissMode="interactive"
        onScroll={handleScroll}
        scrollEventThrottle={16}
        onScrollToIndexFailed={(info) => {
          flatListRef.current?.scrollToOffset({
            offset: info.averageItemLength * info.index,
            animated: true,
          });
          setTimeout(() => {
            flatListRef.current?.scrollToIndex({ index: info.index, animated: true, viewPosition: 0.5 });
          }, 200);
        }}
        onContentSizeChange={() => {
          if (messages.length > 0) {
            flatListRef.current?.scrollToEnd({ animated: false });
          }
        }}
        ListEmptyComponent={
          <View style={styles.emptyContainer}>
            <ImageBackground
              source={require('@/assets/m.png')}
              style={styles.brandingBackground}
              resizeMode="contain"
              imageStyle={styles.brandingImage}>
              <WebBlur style={styles.blurContainer}>
                <Text style={styles.watermarkText}>MANONYM</Text>
                <Text style={styles.watermarkSubtext}>Private. Temporary. Secure.</Text>
              </WebBlur>
            </ImageBackground>
          </View>
        }
      />

      {showScrollToBottom && (
        <TouchableOpacity
          style={styles.scrollToBottomButton}
          onPress={scrollToBottom}
          activeOpacity={0.8}>
          <ChevronDown size={24} color="#fff" />
        </TouchableOpacity>
      )}

      <View style={[
        styles.inputContainer,
        {
          paddingBottom: Platform.OS === 'ios'
            ? Math.max(insets.bottom, 12)
            : 12,
        }
      ]}>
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
        <View style={styles.inputRow}>
          <TouchableOpacity
            onPress={() => setGifPickerVisible(true)}
            style={styles.attachButton}>
            <Text style={styles.gifButtonText}>😀</Text>
          </TouchableOpacity>
          <View style={styles.inputWrapper}>
            <TextInput
              style={styles.input}
              value={inputText}
              onChangeText={setInputText}
              placeholder="Type a message..."
              placeholderTextColor="#666"
              multiline
              numberOfLines={1}
              onFocus={handleInputFocus}
              {...(Platform.OS === 'web' && isDesktop ? {
                onKeyPress: (e: any) => {
                  if (e.nativeEvent.key === 'Enter' && !e.nativeEvent.shiftKey) {
                    e.preventDefault();
                    if (inputText.trim()) handleSend();
                  }
                },
              } : {})}
            />
            {!inputText.trim() && (
              <View>
                {showMediaTooltip && Platform.OS === 'web' && (
                  <View style={styles.mediaTooltip}>
                    <Text style={styles.mediaTooltipText}>Download the app to send media</Text>
                  </View>
                )}
                <TouchableOpacity
                  style={styles.cameraIconButton}
                  onPress={() => {
                    if (Platform.OS === 'web') {
                      setShowMediaTooltip(true);
                      setTimeout(() => setShowMediaTooltip(false), 3000);
                    } else {
                      setInlineCameraVisible(true);
                    }
                  }}>
                  <Camera size={22} color={Platform.OS === 'web' ? '#666' : '#4CAF50'} />
                </TouchableOpacity>
              </View>
            )}
          </View>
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
          allMedia={messages
            .filter((msg) => msg.media_url && msg.media_type)
            .map((msg) => ({
              url: msg.media_url!,
              type: msg.media_type!,
            }))}
          initialIndex={selectedMedia.initialIndex}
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

      <StickerPicker
        visible={stickerPickerVisible}
        onClose={() => setStickerPickerVisible(false)}
        onSelectSticker={handleStickerSelect}
      />

      <GifPicker
        visible={gifPickerVisible}
        onClose={() => setGifPickerVisible(false)}
        onSelectGif={handleGifSelect}
      />

      <InlineCameraView
        visible={inlineCameraVisible}
        onClose={() => setInlineCameraVisible(false)}
        onPhotoCapture={(uri) => {
          setInlineCameraVisible(false);
          setEditorMedia({ uri, type: 'image' });
          setMediaEditorVisible(true);
        }}
        onVideoCapture={(uri) => {
          setInlineCameraVisible(false);
          setEditorMedia({ uri, type: 'video' });
          setMediaEditorVisible(true);
        }}
        onOpenGallery={() => {
          setInlineCameraVisible(false);
          setPhoneGalleryVisible(true);
        }}
      />

      <PhoneGallery
        visible={phoneGalleryVisible}
        onClose={() => setPhoneGalleryVisible(false)}
        onImageSelect={(uri) => {
          setPhoneGalleryVisible(false);
          setEditorMedia({ uri, type: 'image' });
          setMediaEditorVisible(true);
        }}
        onVideoSelect={(uri) => {
          setPhoneGalleryVisible(false);
          setEditorMedia({ uri, type: 'video' });
          setMediaEditorVisible(true);
        }}
        onOpenCamera={() => {
          setPhoneGalleryVisible(false);
          setInlineCameraVisible(true);
        }}
      />

      {editorMedia && (
        <MediaEditor
          visible={mediaEditorVisible}
          mediaUri={editorMedia.uri}
          mediaType={editorMedia.type}
          onClose={() => {
            setMediaEditorVisible(false);
            setEditorMedia(null);
          }}
          onSave={async (editedUri, caption) => {
            setMediaEditorVisible(false);
            const type = editorMedia.type;
            setEditorMedia(null);

            // Send directly without preview
            if (!room) return;

            const replyId = replyingTo && !replyingTo.pending ? replyingTo.id : null;
            const replyToMessage = replyingTo;
            setReplyingTo(null);

            const tempId = `temp-${Date.now()}`;
            const tempMessage: Message = {
              id: tempId,
              room_id: room.id,
              content: caption || null,
              media_url: editedUri,
              media_type: type,
              session_id: sessionId,
              created_at: new Date().toISOString(),
              expires_at: room.expires_at || new Date(Date.now() + 24 * 60 * 60 * 1000).toISOString(),
              reactions: [],
              reply_to_id: replyId,
              reply_to: replyToMessage,
              pending: true,
            };

            setMessages((prev) => [...prev, tempMessage]);

            try {
              const uploadedUrl = await MediaService.uploadMedia(editedUri, type, room.id);

              let encryptedCaption: string | null = caption || null;
              const roomKey = await getRoomKey(room.id);
              if (roomKey && encryptedCaption) {
                encryptedCaption = await encryptMessage(encryptedCaption, roomKey);
              }

              const { data, error } = await supabase
                .from('messages')
                .insert({
                  room_id: room.id,
                  content: encryptedCaption,
                  media_url: uploadedUrl,
                  media_type: type,
                  session_id: sessionId,
                  reply_to_id: replyId,
                  expires_at: room.expires_at || new Date(Date.now() + 24 * 60 * 60 * 1000).toISOString(),
                })
                .select()
                .single();

              if (error) throw error;

              setMessages((prev) =>
                prev.map((msg) =>
                  msg.id === tempId
                    ? { ...data, reactions: [], reply_to: replyToMessage }
                    : msg
                )
              );

              setTimeout(() => scrollToBottom(true), 100);
            } catch (error) {
              console.error('Error sending media:', error);
              setMessages((prev) => prev.filter((msg) => msg.id !== tempId));
              showToast('Error', 'Failed to send media');
            }
          }}
        />
      )}

      {room && !isDmRoom && (
        <QRCodeModal
          visible={qrModalVisible}
          onClose={() => setQrModalVisible(false)}
          roomCode={room.room_code}
          joinUrl={roomKey ? buildShareUrl(`${DEEP_LINK_DOMAIN}/join/${room.room_code}`, roomKey) : `${DEEP_LINK_DOMAIN}/join/${room.room_code}`}
        />
      )}
    </KeyboardAvoidingView>

      {toast && (
        <View style={styles.toastContainer}>
          <View style={styles.toastContent}>
            <Text style={styles.toastTitle}>{toast.title}</Text>
            {toast.message && <Text style={styles.toastMessage}>{toast.message}</Text>}
          </View>
        </View>
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  desktopOuter: {
    flex: 1,
    backgroundColor: '#0a0a0a',
  },
  desktopOuterActive: {
    alignItems: 'center',
    backgroundColor: '#050505',
    paddingVertical: 0,
  },
  container: {
    flex: 1,
    backgroundColor: '#0a0a0a',
    width: '100%',
  },
  containerDesktop: {
    maxWidth: 720,
    borderLeftWidth: 1,
    borderRightWidth: 1,
    borderColor: '#222',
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
  headerDesktop: {
    paddingTop: 16,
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
  headerSubRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    marginTop: 2,
  },
  encryptedBadge: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 3,
  },
  encryptedText: {
    fontSize: 10,
    color: '#4CAF50',
    fontWeight: '600',
  },
  unencryptedBadge: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 3,
  },
  unencryptedText: {
    fontSize: 10,
    color: '#ff9800',
    fontWeight: '600',
  },
  headerSubtitle: {
    fontSize: 12,
    color: '#888',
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
  offlineBanner: {
    backgroundColor: '#ff9800',
    padding: 8,
    alignItems: 'center',
  },
  offlineBannerText: {
    fontSize: 12,
    color: '#fff',
    fontWeight: '500',
    textAlign: 'center',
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
  brandingBackground: {
    width: 300,
    height: 300,
    justifyContent: 'center',
    alignItems: 'center',
  },
  brandingImage: {
    opacity: 0.15,
  },
  blurContainer: {
    width: '100%',
    height: '100%',
    justifyContent: 'center',
    alignItems: 'center',
    borderRadius: 20,
    overflow: 'hidden',
  },
  watermarkText: {
    fontSize: 48,
    fontWeight: '700',
    color: '#4CAF50',
    letterSpacing: 4,
    marginBottom: 8,
  },
  watermarkSubtext: {
    fontSize: 14,
    color: '#888',
    letterSpacing: 2,
    textTransform: 'uppercase',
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
  shareIconLeft: {
    position: 'absolute',
    left: 0,
    top: '50%',
    marginTop: -9,
    zIndex: -1,
  },
  shareIconRight: {
    position: 'absolute',
    right: 0,
    top: '50%',
    marginTop: -9,
    zIndex: -1,
  },
  inputContainer: {
    backgroundColor: 'transparent',
    padding: 12,
  },
  attachButton: {
    alignSelf: 'flex-end',
    marginBottom: 8,
  },
  gifButtonText: {
    fontSize: 24,
  },
  inputRow: {
    flexDirection: 'row',
    alignItems: 'flex-end',
    gap: 12,
  },
  inputWrapper: {
    flex: 1,
    position: 'relative',
    justifyContent: 'center',
  },
  input: {
    flex: 1,
    backgroundColor: '#0a0a0a',
    borderWidth: 1,
    borderColor: '#333',
    borderRadius: 50,
    paddingHorizontal: 16,
    paddingRight: 48,
    paddingVertical: 10,
    fontSize: 16,
    color: '#fff',
    height: 40,
    maxHeight: 100,
  },
  cameraIconButton: {
    position: 'absolute',
    right: 12,
    bottom: 10,
    padding: 4,
  },
  mediaTooltip: {
    position: 'absolute',
    bottom: 40,
    right: 0,
    backgroundColor: '#1a1a1a',
    borderRadius: 8,
    paddingHorizontal: 12,
    paddingVertical: 8,
    borderWidth: 1,
    borderColor: '#333',
    zIndex: 10,
    width: 200,
  },
  mediaTooltipText: {
    color: '#ccc',
    fontSize: 12,
    textAlign: 'center',
  },
  sendButton: {
    backgroundColor: '#4CAF50',
    width: 44,
    height: 44,
    borderRadius: 22,
    justifyContent: 'center',
    alignItems: 'center',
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
  scrollToBottomButton: {
    position: 'absolute',
    right: 20,
    bottom: 90,
    width: 44,
    height: 44,
    borderRadius: 22,
    backgroundColor: '#4CAF50',
    justifyContent: 'center',
    alignItems: 'center',
    shadowColor: '#000',
    shadowOffset: {
      width: 0,
      height: 2,
    },
    shadowOpacity: 0.25,
    shadowRadius: 3.84,
    elevation: 5,
  },
  toastContainer: {
    position: 'absolute',
    top: 100,
    left: 0,
    right: 0,
    alignItems: 'center',
    zIndex: 9999,
    pointerEvents: 'none',
  },
  toastContent: {
    backgroundColor: '#1a1a1a',
    borderWidth: 1,
    borderColor: '#333',
    borderRadius: 12,
    paddingHorizontal: 20,
    paddingVertical: 12,
    maxWidth: 320,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.3,
    shadowRadius: 8,
    elevation: 8,
  },
  toastTitle: {
    color: '#fff',
    fontSize: 15,
    fontWeight: '600',
    textAlign: 'center',
  },
  toastMessage: {
    color: '#aaa',
    fontSize: 13,
    textAlign: 'center',
    marginTop: 4,
  },
});
