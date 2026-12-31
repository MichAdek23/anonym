import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import {
  FlatList,
  Keyboard,
  NativeScrollEvent,
  NativeSyntheticEvent,
  Platform,
  Pressable,
  ScrollView,
  Share,
  StyleSheet,
  Text,
  View,
  useWindowDimensions,
} from 'react-native';
import * as Clipboard from 'expo-clipboard';
import { useLocalSearchParams, useRouter } from 'expo-router';
import {
  ArrowDown,
  ArrowLeft,
  ImageDown,
  Lock,
  UserPlus,
  WifiOff,
  X,
} from 'lucide-react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { AttachmentSheet } from '@/components/chat/AttachmentSheet';
import { Composer, ComposerHandle } from '@/components/chat/Composer';
import { EmptyRoom } from '@/components/chat/EmptyRoom';
import {
  ExpressionSheet,
  ExpressionTab,
} from '@/components/chat/ExpressionSheet';
import { MessageActionsSheet } from '@/components/chat/MessageActionsSheet';
import { MessageRow } from '@/components/chat/MessageRow';
import { SafetyRequest, SafetySheet } from '@/components/chat/SafetySheet';
import { TypingBubble } from '@/components/chat/TypingBubble';
import { VoiceRecorder } from '@/components/chat/VoiceRecorder';
import { ShareImageSheet } from '@/components/chat/ShareImageSheet';
import { InlineCameraView } from '@/components/InlineCameraView';
import { MediaEditor } from '@/components/MediaEditor';
import { MediaViewer } from '@/components/MediaViewer';
import { PhoneGallery } from '@/components/PhoneGallery';
import { QRCodeModal } from '@/components/QRCodeModal';
import { afterSheetCloses } from '@/components/ui/BottomSheet';
import { Button } from '@/components/ui/Button';
import { KeyboardView, useKeyboardOpen } from '@/components/ui/Keyboard';
import { Notice } from '@/components/ui/Notice';
import { useChatRoom } from '@/hooks/useChatRoom';
import { RoomAccessContext } from '@/hooks/useMedia';
import { useNow } from '@/hooks/useNow';
import { ChatIdentity, getChatIdentity } from '@/lib/chatIdentity';
import { joinUrl } from '@/lib/config';
import { formatCode } from '@/lib/crypto';
import { formatDayLabel, formatTimeLeft, isSameDay } from '@/lib/dateUtils';
import { MediaSelection, openMedia, pickFromSystem } from '@/lib/media';
import { forgetRoom } from '@/lib/rooms';
import { blockChat, setBlocked, withoutBlocked } from '@/lib/safety';
import { CAN_RECORD_VOICE } from '@/lib/voice/recorder';
import { addSticker } from '@/lib/stickers';
import { colors, DESKTOP_BREAKPOINT } from '@/lib/theme';
import { Toast } from '@/lib/toast';
import { Message } from '@/types/chat';

const MAX_WIDTH = 860;
const GROUP_WITHIN_MS = 5 * 60 * 1000;
const NOBODY: string[] = [];
const NEAR_BOTTOM = 90;
const MAX_EXPORT = 30;
const isWeb = Platform.OS === 'web';

function startsGroup(message: Message, previous?: Message) {
  return (
    !previous ||
    previous.senderId !== message.senderId ||
    !isSameDay(previous.createdAt, message.createdAt) ||
    Date.parse(message.createdAt) - Date.parse(previous.createdAt) >
      GROUP_WITHIN_MS
  );
}

export default function ChatScreen() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const router = useRouter();
  const chat = useChatRoom(id);
  const { room, senderId, status } = chat;
  const [blocked, setBlockedHere] = useState<string[] | null>(null);
  const hidden = blocked ?? room?.blocked ?? NOBODY;
  const messages = useMemo(
    () => withoutBlocked(chat.messages, hidden),
    [chat.messages, hidden],
  );
  const now = useNow();

  const goHome = useCallback(
    () => (router.canGoBack() ? router.back() : router.replace('/open')),
    [router],
  );
  const timeLeft = room && formatTimeLeft(room.expiresAt, now);
  const expired = status === 'gone' || (!!room && !timeLeft);

  useEffect(() => {
    if (expired) forgetRoom(id);
  }, [expired, id]);

  if (status === 'missing') {
    return (
      <Notice
        title="This device can’t open that room"
        body="The key to a room stays on the device that joined it. Use the room code or invite link to join."
        action={{
          label: 'Go to start',
          onPress: () => router.replace('/open'),
        }}
      />
    );
  }
  if (expired) {
    return (
      <Notice
        title="This room has self-destructed"
        body="Its messages, photos and videos are gone for everyone."
        action={{
          label: 'Start a new room',
          onPress: () => router.replace('/open'),
        }}
      />
    );
  }
  if (status === 'loading' || !room) return <Notice loading />;

  return (
    <RoomAccessContext.Provider value={chat.access}>
      <ChatRoomView
        chat={chat}
        room={room}
        messages={messages}
        senderId={senderId}
        timeLeft={timeLeft!}
        blocked={hidden}
        onBlockedChange={(people) => {
          setBlockedHere(people);
          setBlocked(room, people);
        }}
        onBack={goHome}
      />
    </RoomAccessContext.Provider>
  );
}

interface ChatRoomViewProps {
  chat: ReturnType<typeof useChatRoom>;
  room: NonNullable<ReturnType<typeof useChatRoom>['room']>;
  messages: Message[];
  senderId: string;
  timeLeft: string;
  blocked: string[];
  onBlockedChange: (people: string[]) => void;
  onBack: () => void;
}

function ChatRoomView({
  chat,
  room,
  messages,
  senderId,
  timeLeft,
  blocked,
  onBlockedChange,
  onBack,
}: ChatRoomViewProps) {
  const insets = useSafeAreaInsets();
  const { width } = useWindowDimensions();
  const keyboardOpen = useKeyboardOpen();
  const isDesktop = width >= DESKTOP_BREAKPOINT;
  const maxMediaWidth = Math.min(300, width * 0.68);

  const listRef = useRef<FlatList<Message>>(null);
  const composerRef = useRef<ComposerHandle>(null);
  const atBottom = useRef(true);
  const lastOffset = useRef(0);
  const lastSeen = useRef<string | undefined>(undefined);
  const forceScroll = useRef(false);

  const [replyingTo, setReplyingTo] = useState<Message | null>(null);
  const [actions, setActions] = useState<{
    message: Message;
    emojis: boolean;
  } | null>(null);
  const [safety, setSafety] = useState<SafetyRequest | null>(null);
  const [exporting, setExporting] = useState<Message[] | null>(null);
  /** Ids chosen for export, or null when not choosing. */
  const [selection, setSelection] = useState<string[] | null>(null);
  const [viewing, setViewing] = useState<string | null>(null);
  const [showInvite, setShowInvite] = useState(false);
  const [showAttach, setShowAttach] = useState(false);
  const [showGallery, setShowGallery] = useState(false);
  const [showCamera, setShowCamera] = useState(false);
  const [recording, setRecording] = useState(false);
  const [expressions, setExpressions] = useState<ExpressionTab | null>(null);
  const [lastTab, setLastTab] = useState<ExpressionTab>('emoji');
  const [drafts, setDrafts] = useState<MediaSelection[]>([]);
  const [highlighted, setHighlighted] = useState<string | null>(null);
  const [showDown, setShowDown] = useState(false);
  const [unseen, setUnseen] = useState(0);

  /* ---------- Who is who ---------- */

  const isGroup = room.kind === 'group';
  const identities = useMemo(() => {
    const map = new Map<string, ChatIdentity>();
    if (isGroup) {
      for (const { senderId: id } of messages) {
        if (!map.has(id)) map.set(id, getChatIdentity(room.id, id));
      }
    }
    return map;
  }, [messages, isGroup, room.id]);

  const title = isGroup
    ? `Room ${formatCode(room.code!)}`
    : room.isLinkOwner
      ? 'Anonymous visitor'
      : (room.title ?? 'Private chat');

  /* ---------- Scrolling ---------- */

  const scrollToBottom = useCallback((animated = true) => {
    // The list's own scrollToEnd guesses at rows it hasn't measured, such as new photos.
    const scroller = listRef.current?.getNativeScrollRef() as ScrollView | null;
    scroller?.scrollToEnd({ animated });
    atBottom.current = true;
    setShowDown(false);
    setUnseen(0);
  }, []);

  const onScroll = useCallback(
    (event: NativeSyntheticEvent<NativeScrollEvent>) => {
      const { contentOffset, contentSize, layoutMeasurement } =
        event.nativeEvent;
      const near =
        contentSize.height - contentOffset.y - layoutMeasurement.height <
        NEAR_BOTTOM;
      const movedUp = contentOffset.y < lastOffset.current - 1;
      lastOffset.current = contentOffset.y;
      // A photo arriving also puts the end out of view; only scrolling up means leaving it.
      if (!near && !movedUp && atBottom.current) return;
      atBottom.current = near;
      setShowDown(!near);
      if (near) setUnseen(0);
    },
    [],
  );

  // New messages keep the view at the bottom only for someone who is already there.
  const newest = messages.at(-1);
  useEffect(() => {
    if (!newest || newest.id === lastSeen.current) return;
    const seenIndex = messages.findIndex((m) => m.id === lastSeen.current);
    const isFirstLoad = lastSeen.current === undefined;
    lastSeen.current = newest.id;
    if (isFirstLoad) return;
    if (newest.senderId === senderId) {
      forceScroll.current = true;
    } else if (!atBottom.current && seenIndex >= 0) {
      const added = messages
        .slice(seenIndex + 1)
        .filter((m) => m.senderId !== senderId).length;
      setUnseen((count) => count + added);
    }
  }, [newest, messages, senderId]);

  const onContentSizeChange = useCallback(() => {
    if (!atBottom.current && !forceScroll.current) return;
    forceScroll.current = false;
    scrollToBottom(false);
  }, [scrollToBottom]);

  const jumpTo = useCallback(
    (messageId: string) => {
      const index = messages.findIndex((m) => m.id === messageId);
      if (index < 0) return;
      atBottom.current = false;
      listRef.current?.scrollToIndex({
        index,
        viewPosition: 0.4,
        animated: true,
      });
      setHighlighted(messageId);
      setTimeout(() => setHighlighted(null), 1500);
    },
    [messages],
  );

  /* ---------- Sending ---------- */

  const takeReply = () => {
    setReplyingTo(null);
    return replyingTo;
  };

  const openPicker = useCallback(async () => {
    try {
      const picked = await pickFromSystem();
      if (picked.length > 0) setDrafts(picked);
    } catch (error) {
      console.error('Picker error:', error);
      Toast.quick('Couldn’t open your photos', 'Please try again.');
    }
  }, []);

  const openGallery = useCallback(() => {
    // Android's own photo picker shows everything without asking for access to all
    // photos, which Google Play restricts. Browsers have their own picker as well.
    if (Platform.OS === 'ios') setShowGallery(true);
    else openPicker();
  }, [openPicker]);

  const closeAttachThen = (action: () => void) => () => {
    setShowAttach(false);
    afterSheetCloses(action);
  };

  const review = (items: MediaSelection[]) =>
    afterSheetCloses(() => setDrafts(items));

  // Pasting or dropping a picture anywhere in the chat.
  useEffect(() => {
    if (!isWeb) return;
    const take = (files: FileList | undefined, event: Event) => {
      const items = Array.from(files ?? [])
        .filter((file) => /^(image|video)\//.test(file.type))
        .slice(0, 10)
        .map((file): MediaSelection => ({
          uri: URL.createObjectURL(file),
          type: file.type.startsWith('video/') ? 'video' : 'image',
        }));
      if (items.length === 0) return;
      event.preventDefault();
      setDrafts(items);
    };
    const onPaste = (event: ClipboardEvent) =>
      take(event.clipboardData?.files, event);
    const onDrop = (event: DragEvent) => take(event.dataTransfer?.files, event);
    const allowDrop = (event: DragEvent) => event.preventDefault();
    window.addEventListener('paste', onPaste);
    window.addEventListener('dragover', allowDrop);
    window.addEventListener('drop', onDrop);
    return () => {
      window.removeEventListener('paste', onPaste);
      window.removeEventListener('dragover', allowDrop);
      window.removeEventListener('drop', onDrop);
    };
  }, []);

  /* ---------- Message actions ---------- */

  const reply = useCallback((message: Message) => {
    setReplyingTo(message);
    composerRef.current?.focus();
  }, []);

  const openActions = useCallback((message: Message, emojis = false) => {
    Keyboard.dismiss();
    setActions({ message, emojis });
  }, []);

  const toggleSelected = useCallback((messageId: string) => {
    setSelection((ids) => {
      if (!ids) return ids;
      if (ids.includes(messageId)) return ids.filter((id) => id !== messageId);
      if (ids.length < MAX_EXPORT) return [...ids, messageId];
      Toast.quick(`Up to ${MAX_EXPORT} messages at a time`);
      return ids;
    });
  }, []);

  const exportSelection = () => {
    setExporting(messages.filter((m) => selection?.includes(m.id)));
    setSelection(null);
  };

  const keepSticker = async (message: Message) => {
    try {
      const uri = await openMedia(chat.access!, message.media!);
      await addSticker(uri);
      Toast.quick('Added to your stickers');
    } catch (error) {
      console.warn('Could not keep sticker:', error);
      Toast.quick('Couldn’t add that sticker');
    }
  };

  const copy = async (text: string, what: string) => {
    await Clipboard.setStringAsync(text);
    Toast.quick(what);
  };

  const shareText = async (message: Message) => {
    try {
      await Share.share({ message: message.content! });
    } catch (error) {
      // Not every browser can share; copying is the next best thing.
      if ((error as Error)?.name !== 'AbortError')
        copy(message.content!, 'Message copied');
    }
  };

  const openMediaMessage = useCallback((message: Message) => {
    if (!message.media?.sticker) setViewing(message.id);
  }, []);

  const sentMessages = messages.filter((m) => !m.pending && !m.failed);

  const mediaItems = useMemo(
    () =>
      messages.flatMap((m) =>
        m.media && !m.media.sticker && m.media.kind !== 'audio'
          ? [{ id: m.id, media: m.media }]
          : [],
      ),
    [messages],
  );
  // The sheet shows the message as it is now, not as it was when it was opened.
  const actionMessage = actions
    ? (chat.byId.get(actions.message.id) ?? null)
    : null;

  const closeRecorder = useCallback((problem?: string) => {
    setRecording(false);
    if (problem) Toast.quick(problem);
  }, []);

  const quoted = (messageId: string) => {
    const message = chat.byId.get(messageId);
    return message && !blocked.includes(message.senderId) ? message : undefined;
  };

  const askSafety = (type: SafetyRequest['type']) => (message: Message) =>
    afterSheetCloses(() =>
      setSafety({
        type,
        message,
        name: identities.get(message.senderId)?.name ?? 'this person',
      }),
    );

  const block = async (message: Message) => {
    if (isGroup) {
      setReplyingTo(null);
      onBlockedChange([...blocked, message.senderId]);
      return;
    }
    await blockChat(room);
    Toast.quick('Blocked', 'The chat is gone from this device.');
    onBack();
  };

  const renderItem = ({ item, index }: { item: Message; index: number }) => {
    const previous = messages[index - 1];
    const next = messages[index + 1];
    const newDay = !previous || !isSameDay(previous.createdAt, item.createdAt);
    return (
      <>
        {newDay && (
          <View style={styles.day}>
            <Text style={styles.dayText}>{formatDayLabel(item.createdAt)}</Text>
          </View>
        )}
        <MessageRow
          message={item}
          replyTo={item.replyToId ? quoted(item.replyToId) : undefined}
          senderId={senderId}
          identity={identities.get(item.senderId)}
          isFirst={startsGroup(item, previous)}
          isLast={!next || startsGroup(next, item)}
          isDesktop={isDesktop}
          maxMediaWidth={maxMediaWidth}
          highlighted={highlighted === item.id}
          selected={selection?.includes(item.id)}
          onSelect={toggleSelected}
          onReply={reply}
          onOpenActions={openActions}
          onToggleReaction={chat.toggleReaction}
          onMediaPress={openMediaMessage}
          onReplyPress={jumpTo}
          onRetry={chat.retry}
          onDiscard={chat.discard}
        />
      </>
    );
  };

  const me = isGroup ? getChatIdentity(room.id, senderId) : null;
  const invite = isGroup ? joinUrl(room.code!) : '';

  return (
    <KeyboardView style={[styles.screen, { paddingTop: insets.top }]}>
      {selection ? (
        <View style={styles.header}>
          <Pressable
            style={styles.headerButton}
            onPress={() => setSelection(null)}
            accessibilityRole="button"
            accessibilityLabel="Cancel"
          >
            <X size={24} color={colors.text} />
          </Pressable>
          <Text
            style={[styles.title, styles.flex]}
            accessibilityLiveRegion="polite"
          >
            {selection.length
              ? `${selection.length} selected`
              : 'Tap messages to export'}
          </Text>
          <Pressable
            style={styles.invite}
            onPress={() =>
              setSelection(sentMessages.slice(-MAX_EXPORT).map((m) => m.id))
            }
            accessibilityRole="button"
          >
            <Text style={styles.inviteText}>
              {sentMessages.length > MAX_EXPORT
                ? `Latest ${MAX_EXPORT}`
                : 'Select all'}
            </Text>
          </Pressable>
        </View>
      ) : (
        <View style={styles.header}>
          <Pressable
            style={styles.headerButton}
            onPress={onBack}
            accessibilityRole="button"
            accessibilityLabel="Back"
          >
            <ArrowLeft size={24} color={colors.text} />
          </Pressable>
          <View style={styles.headerText}>
            <Text
              style={styles.title}
              numberOfLines={1}
              accessibilityRole="header"
            >
              {title}
            </Text>
            <View style={styles.subtitleRow}>
              <Lock size={12} color={colors.textMuted} />
              <Text style={styles.subtitle} numberOfLines={1}>
                {chat.othersTyping ? (
                  <Text style={styles.typing}>typing…</Text>
                ) : (
                  `Encrypted · ${timeLeft} left${
                    me && messages.length > 0 ? ` · You’re ${me.name}` : ''
                  }`
                )}
              </Text>
            </View>
          </View>
          {sentMessages.length > 0 && (
            <Pressable
              style={styles.headerButton}
              onPress={() => {
                Keyboard.dismiss();
                setSelection([]);
              }}
              accessibilityRole="button"
              accessibilityLabel="Export chat as an image"
            >
              <ImageDown size={21} color={colors.textMuted} />
            </Pressable>
          )}
          {isGroup && (
            <Pressable
              style={styles.invite}
              onPress={() => setShowInvite(true)}
              accessibilityRole="button"
              accessibilityLabel="Invite"
            >
              <UserPlus size={17} color={colors.primary} />
              {(isDesktop || messages.length === 0) && (
                <Text style={styles.inviteText}>Invite</Text>
              )}
            </Pressable>
          )}
        </View>
      )}

      {!chat.online && (
        <View style={styles.offline} accessibilityLiveRegion="polite">
          <WifiOff size={15} color={colors.warning} />
          <Text style={styles.offlineText}>
            Reconnecting… Messages you send will go out when you’re back.
          </Text>
        </View>
      )}

      {isGroup && blocked.length > 0 && (
        <View style={styles.blocked}>
          <Text style={styles.blockedText}>
            {blocked.length === 1
              ? '1 person blocked'
              : `${blocked.length} people blocked`}
          </Text>
          <Pressable
            onPress={() => onBlockedChange([])}
            hitSlop={12}
            accessibilityRole="button"
          >
            <Text style={styles.unblock}>
              {blocked.length === 1 ? 'Unblock' : 'Unblock all'}
            </Text>
          </Pressable>
        </View>
      )}

      <View style={[styles.flex, styles.column]}>
        {messages.length === 0 ? (
          <EmptyRoom
            roomCode={room.code}
            onCopyLink={() => copy(invite, 'Invite link copied')}
            onShowQr={() => setShowInvite(true)}
          />
        ) : (
          <FlatList
            ref={listRef}
            data={messages}
            renderItem={renderItem}
            keyExtractor={(item) => item.id}
            style={styles.flex}
            contentContainerStyle={styles.listContent}
            ListFooterComponent={chat.othersTyping ? <TypingBubble /> : null}
            onScroll={onScroll}
            scrollEventThrottle={64}
            onContentSizeChange={onContentSizeChange}
            onLayout={onContentSizeChange}
            onScrollToIndexFailed={({ index, averageItemLength }) => {
              listRef.current?.scrollToOffset({
                offset: index * averageItemLength,
                animated: false,
              });
              setTimeout(
                () =>
                  listRef.current?.scrollToIndex({
                    index,
                    viewPosition: 0.4,
                    animated: true,
                  }),
                80,
              );
            }}
            initialNumToRender={30}
            maxToRenderPerBatch={30}
            windowSize={15}
            keyboardShouldPersistTaps="handled"
            keyboardDismissMode="interactive"
          />
        )}

        {showDown && (
          <Pressable
            style={styles.down}
            onPress={() => scrollToBottom()}
            accessibilityRole="button"
            accessibilityLabel={
              unseen
                ? `${unseen} new messages. Go to latest`
                : 'Go to latest message'
            }
          >
            <ArrowDown
              size={20}
              color={unseen ? colors.onPrimary : colors.text}
            />
            {unseen > 0 && <Text style={styles.downText}>{unseen} new</Text>}
            {unseen > 0 && <View style={styles.downActive} />}
          </Pressable>
        )}

        {selection && (
          <View
            style={[
              styles.exportBar,
              { paddingBottom: Math.max(insets.bottom, 12) },
            ]}
          >
            <Button
              label="Export as image"
              icon={(color) => <ImageDown size={19} color={color} />}
              onPress={exportSelection}
              disabled={selection.length === 0}
            />
          </View>
        )}
        {/* Hidden rather than removed while choosing, so a half-written message survives. */}
        <View
          style={[
            { paddingBottom: keyboardOpen ? 8 : Math.max(insets.bottom, 8) },
            selection && styles.hidden,
          ]}
        >
          {recording && (
            <VoiceRecorder
              onSend={(note) => chat.sendVoice(note, takeReply())}
              onClose={closeRecorder}
            />
          )}
          <Composer
            ref={composerRef}
            hidden={recording}
            onVoice={
              CAN_RECORD_VOICE
                ? () => {
                    Keyboard.dismiss();
                    setRecording(true);
                  }
                : undefined
            }
            replyingTo={replyingTo}
            replyLabel={
              replyingTo?.senderId === senderId
                ? 'Replying to yourself'
                : `Replying to ${identities.get(replyingTo?.senderId ?? '')?.name ?? 'them'}`
            }
            sendOnEnter={isWeb && isDesktop}
            onCancelReply={() => setReplyingTo(null)}
            onSend={(text) => chat.sendText(text, takeReply())}
            onType={chat.onType}
            onAttach={() => {
              Keyboard.dismiss();
              setShowAttach(true);
            }}
            onExpressions={() => {
              Keyboard.dismiss();
              setExpressions(lastTab);
            }}
            onCamera={() => {
              Keyboard.dismiss();
              setShowCamera(true);
            }}
            onPasteImage={(uri) => setDrafts([{ uri, type: 'image' }])}
          />
        </View>
      </View>

      {isGroup && (
        <QRCodeModal
          visible={showInvite}
          onClose={() => setShowInvite(false)}
          roomCode={room.code!}
          joinUrl={invite}
        />
      )}
      <AttachmentSheet
        visible={showAttach}
        onClose={() => setShowAttach(false)}
        onGallery={
          isWeb
            ? () => {
                setShowAttach(false);
                openGallery();
              }
            : closeAttachThen(openGallery)
        }
        onCamera={closeAttachThen(() => setShowCamera(true))}
        onStickers={closeAttachThen(() => setExpressions('stickers'))}
      />
      <ExpressionSheet
        visible={!!expressions}
        initialTab={expressions ?? lastTab}
        onClose={() => {
          if (expressions) setLastTab(expressions);
          setExpressions(null);
        }}
        onEmoji={(emoji) => composerRef.current?.insert(emoji)}
        onSticker={(uri) =>
          chat.sendMedia(
            [{ uri, type: 'image', sticker: true }],
            '',
            takeReply(),
          )
        }
      />
      <MessageActionsSheet
        message={actionMessage}
        senderId={senderId}
        startWithEmojis={actions?.emojis ?? false}
        onClose={() => setActions(null)}
        onReact={chat.toggleReaction}
        onReply={(message) => afterSheetCloses(() => reply(message))}
        onCopy={(message) => copy(message.content!, 'Message copied')}
        onShareText={(message) =>
          isWeb
            ? shareText(message)
            : afterSheetCloses(() => shareText(message))
        }
        onShareImage={(message) =>
          afterSheetCloses(() => setExporting([message]))
        }
        onSelect={(message) => setSelection([message.id])}
        onKeepSticker={keepSticker}
        onBlock={askSafety('block')}
        onReport={askSafety('report')}
      />
      <SafetySheet
        room={room}
        request={safety}
        onClose={() => setSafety(null)}
        onBlock={block}
        onReported={() => Toast.quick('Report sent', 'Thank you.')}
      />
      <ShareImageSheet
        messages={exporting}
        senderId={senderId}
        identities={identities}
        onClose={() => setExporting(null)}
      />
      {!isWeb && (
        <>
          <PhoneGallery
            visible={showGallery}
            onClose={() => setShowGallery(false)}
            onSelect={(items) => {
              setShowGallery(false);
              review(items);
            }}
            onOpenCamera={() => {
              setShowGallery(false);
              afterSheetCloses(() => setShowCamera(true));
            }}
            onUnavailable={() => {
              setShowGallery(false);
              afterSheetCloses(openPicker);
            }}
          />
          {showCamera && (
            <InlineCameraView
              visible
              onClose={() => setShowCamera(false)}
              onPhotoCapture={(uri) => review([{ uri, type: 'image' }])}
              onVideoCapture={(uri) => review([{ uri, type: 'video' }])}
              onOpenGallery={() => {
                setShowCamera(false);
                afterSheetCloses(openGallery);
              }}
            />
          )}
        </>
      )}
      <MediaEditor
        items={drafts}
        onClose={() => setDrafts([])}
        onSend={(items, caption) => {
          setDrafts([]);
          chat.sendMedia(items, caption, takeReply());
        }}
      />
      {viewing && (
        <MediaViewer
          items={mediaItems}
          initialIndex={Math.max(
            0,
            mediaItems.findIndex((m) => m.id === viewing),
          )}
          onClose={() => setViewing(null)}
        />
      )}
    </KeyboardView>
  );
}

const styles = StyleSheet.create({
  screen: { flex: 1, backgroundColor: colors.bg },
  flex: { flex: 1 },
  column: { width: '100%', maxWidth: MAX_WIDTH, alignSelf: 'center' },
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    height: 60,
    paddingHorizontal: 10,
    borderBottomWidth: 1,
    borderBottomColor: colors.border,
    backgroundColor: colors.surface,
  },
  headerButton: {
    width: 44,
    height: 44,
    alignItems: 'center',
    justifyContent: 'center',
  },
  headerText: { flex: 1 },
  title: { color: colors.text, fontSize: 17, fontWeight: '700' },
  subtitleRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 5,
    marginTop: 2,
  },
  subtitle: { color: colors.textMuted, fontSize: 13, flexShrink: 1 },
  invite: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 7,
    height: 38,
    paddingHorizontal: 14,
    borderRadius: 19,
    backgroundColor: colors.primarySoft,
  },
  inviteText: { color: '#8fe0a1', fontSize: 14, fontWeight: '700' },
  offline: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 8,
    paddingHorizontal: 16,
    paddingVertical: 8,
    backgroundColor: '#2b2214',
  },
  offlineText: { color: colors.warning, fontSize: 13, flexShrink: 1 },
  listContent: {
    flexGrow: 1,
    justifyContent: 'flex-end',
    paddingTop: 12,
    paddingBottom: 6,
  },
  typing: { color: colors.primary, fontWeight: '600' },
  blocked: {
    flexDirection: 'row',
    justifyContent: 'center',
    gap: 10,
    paddingVertical: 8,
    backgroundColor: colors.surface,
  },
  blockedText: { color: colors.textMuted, fontSize: 14 },
  unblock: { color: colors.primary, fontSize: 14, fontWeight: '600' },
  exportBar: { paddingHorizontal: 14, paddingTop: 10 },
  hidden: { display: 'none' },
  day: { alignItems: 'center', marginVertical: 14 },
  dayText: {
    color: colors.textMuted,
    fontSize: 12,
    fontWeight: '600',
    backgroundColor: colors.surface,
    paddingHorizontal: 12,
    paddingVertical: 5,
    borderRadius: 12,
    overflow: 'hidden',
  },
  down: {
    position: 'absolute',
    right: 14,
    bottom: 84,
    minWidth: 42,
    height: 42,
    paddingHorizontal: 11,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 6,
    borderRadius: 21,
    overflow: 'hidden',
    backgroundColor: colors.surfaceRaised,
    borderWidth: 1,
    borderColor: colors.border,
  },
  downActive: {
    ...StyleSheet.absoluteFillObject,
    backgroundColor: colors.primary,
    zIndex: -1,
  },
  downText: { color: colors.onPrimary, fontSize: 14, fontWeight: '700' },
});
