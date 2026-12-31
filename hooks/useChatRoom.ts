import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { AppState } from 'react-native';
import { Message, SavedRoom } from '@/types/chat';
import { api, ApiError, errorMessage, WireMessage, WireRoom } from '@/lib/api';
import { randomId } from '@/lib/crypto';
import {
  MediaSelection,
  RoomAccess,
  uploadMedia,
  VoiceDraft,
} from '@/lib/media';
import { openMessage, sealMessage, sealReactions } from '@/lib/messages';
import {
  discardOutgoing,
  flush,
  getOutgoing,
  onOutcome,
  queueMessage,
} from '@/lib/outbox';
import { cacheKey, getRoom, markRead, roomAccess } from '@/lib/rooms';
import { readJson, writeJson } from '@/lib/storage';
import { useTyping } from './useTyping';
import { Toast } from '@/lib/toast';

const WAIT_SECONDS = 20;
const MAX_CACHED = 500;

/** `missing`: this device has no key for the room. `gone`: the room has self-destructed. */
export type RoomStatus = 'loading' | 'ready' | 'missing' | 'gone';

interface Cache {
  seq: number;
  messages: WireMessage[];
}

type Updates = {
  room: WireRoom;
  messages: WireMessage[];
  seq: number;
  typing?: boolean;
};

/** Confirmed messages in the room's order, then whatever is still on its way. */
const inOrder = (a: Message, b: Message) =>
  a.place && b.place
    ? a.place - b.place
    : (b.place ? 1 : 0) - (a.place ? 1 : 0) ||
      a.createdAt.localeCompare(b.createdAt);

export function useChatRoom(id: string) {
  const [status, setStatus] = useState<RoomStatus>('loading');
  const [room, setRoom] = useState<SavedRoom | null>(null);
  const [access, setAccess] = useState<RoomAccess | null>(null);
  const [senderId, setSenderId] = useState('');
  const [messages, setMessages] = useState<Message[]>([]);
  const [online, setOnline] = useState(true);
  const [othersTyping, setOthersTyping] = useState(false);
  const [active, setActive] = useState(AppState.currentState !== 'background');

  const messagesRef = useRef<Message[]>([]);
  messagesRef.current = messages;
  const cache = useRef(new Map<string, WireMessage>());
  const cursor = useRef(0);
  /** Local copies of media this device sent, so they needn't be downloaded again. */
  const picks = useRef(new Map<string, string>());
  /** Own reactions not confirmed yet. They win over what the server still says. */
  const unconfirmed = useRef(new Map<string, string[]>());
  const reactionQueue = useRef<Promise<unknown>>(Promise.resolve());

  const patch = useCallback((messageId: string, changes: Partial<Message>) => {
    setMessages((all) =>
      all.map((m) => (m.id === messageId ? { ...m, ...changes } : m)),
    );
  }, []);

  const receive = useCallback(
    (savedRoom: SavedRoom, me: string, wires: WireMessage[]) => {
      if (wires.length === 0) return;
      const incoming = wires.map((wire) => {
        const message = openMessage(savedRoom, wire);
        const localUri = picks.current.get(message.id);
        if (localUri && message.media)
          message.media = { ...message.media, localUri };
        const mine = unconfirmed.current.get(message.id);
        if (mine) {
          message.reactions = [
            ...message.reactions.filter((r) => r.senderId !== me),
            ...mine.map((emoji) => ({ senderId: me, emoji })),
          ];
        }
        return message;
      });
      setMessages((all) => {
        const byId = new Map(all.map((m) => [m.id, m]));
        for (const message of incoming) byId.set(message.id, message);
        return [...byId.values()].sort(inOrder);
      });
    },
    [],
  );

  // Open the room from this device's storage: key, cached messages, unsent messages.
  useEffect(() => {
    let current = true;
    setStatus('loading');
    setMessages([]);
    cache.current = new Map();
    cursor.current = 0;

    (async () => {
      const saved = await getRoom(id);
      if (!current) return;
      if (!saved) return setStatus('missing');

      const { token, senderId: me } = await roomAccess(saved);
      const [stored, outgoing] = await Promise.all([
        readJson<Cache>(cacheKey(id), { seq: 0, messages: [] }),
        getOutgoing(id),
      ]);
      if (!current) return;
      stored.messages.forEach((wire) => cache.current.set(wire.id, wire));
      cursor.current = stored.seq;

      receive(saved, me, stored.messages);
      const waiting = outgoing.map((item): Message => ({
        ...openMessage(saved, {
          id: item.id,
          seq: 0,
          place: 0,
          sender: me,
          body: item.body,
          file: null,
          reactions: {},
          createdAt: item.createdAt,
        }),
        pending: !item.failed,
        failed: item.failed,
      }));
      setMessages((all) => [
        ...all,
        ...waiting.filter((w) => !all.some((m) => m.id === w.id)),
      ]);

      setRoom(saved);
      setSenderId(me);
      setAccess({ id: saved.id, key: saved.key, token });
      if (stored.messages.length > 0) setStatus('ready');
      flush();
    })().catch((error) => {
      console.error('Could not open room:', error);
      if (current) setStatus('missing');
    });

    return () => {
      current = false;
    };
  }, [id, receive]);

  useEffect(() => {
    const subscription = AppState.addEventListener('change', (state) =>
      setActive(state !== 'background'),
    );
    return () => subscription.remove();
  }, []);

  // Follow the room: each request waits on the server until something changes.
  useEffect(() => {
    if (!room || !access || !active) return;
    const controller = new AbortController();
    let failures = 0;

    const follow = async () => {
      let wait = 0; // the first answer comes at once
      let typing = false;
      while (!controller.signal.aborted) {
        try {
          const updates: Updates = await api<Updates>(
            `/rooms/${room.id}/updates?since=${cursor.current}&wait=${wait}${room.kind === 'dm' ? `&typing=${typing ? 1 : 0}` : ''}`,
            {
              token: access.token,
              signal: controller.signal,
              timeout: (wait + 15) * 1000,
            },
          );
          if (controller.signal.aborted) return;
          failures = 0;
          wait = WAIT_SECONDS;
          cursor.current = updates.seq;
          updates.messages.forEach((wire) => cache.current.set(wire.id, wire));
          receive(room, senderId, updates.messages);
          typing = updates.typing ?? false;
          setOthersTyping(typing);
          setOnline(true);
          setStatus('ready');
          markRead(room.id, updates.room.count);

          if (updates.messages.length > 0) {
            const newest = [...cache.current.values()]
              .sort((a, b) => a.place - b.place)
              .slice(-MAX_CACHED);
            const next: Cache = { seq: updates.seq, messages: newest };
            writeJson(cacheKey(room.id), next);
          }
        } catch (error) {
          if (controller.signal.aborted) return;
          if (error instanceof ApiError && error.status === 404) {
            setStatus('gone');
            return;
          }
          failures++;
          wait = 0;
          typing = false;
          setOthersTyping(false);
          if (failures > 1) setOnline(false);
          setStatus('ready');
          await new Promise((resolve) =>
            setTimeout(resolve, Math.min(15_000, 700 * 2 ** failures)),
          );
        }
      }
    };
    follow();
    return () => {
      controller.abort();
      setOthersTyping(false);
    };
  }, [room, access, senderId, active, receive]);

  useEffect(
    () =>
      onOutcome((roomId, messageId, outcome) => {
        if (!room || roomId !== room.id) return;
        if ('message' in outcome) {
          cache.current.set(messageId, outcome.message);
          receive(room, senderId, [outcome.message]);
        } else {
          patch(messageId, { pending: false, failed: true });
        }
      }),
    [room, senderId, receive, patch],
  );

  const { onType, onSent } = useTyping(access, room?.kind === 'dm');

  const draft = useCallback(
    (
      fields: Pick<Message, 'content' | 'media' | 'replyToId'>,
      offset = 0,
    ): Message => ({
      id: randomId(),
      roomId: id,
      place: 0,
      senderId,
      createdAt: new Date(Date.now() + offset).toISOString(),
      reactions: [],
      pending: true,
      ...fields,
    }),
    [id, senderId],
  );

  const dispatch = useCallback(
    async (message: Message) => {
      if (!room) return;
      await queueMessage({
        id: message.id,
        roomId: room.id,
        body: sealMessage(room, message),
        files: message.media?.file ? [message.media.file.id] : [],
        createdAt: message.createdAt,
      });
    },
    [room],
  );

  const sendText = useCallback(
    (content: string, replyTo: Message | null) => {
      const message = draft({ content, media: null, replyToId: replyTo?.id });
      onSent();
      setMessages((all) => [...all, message]);
      dispatch(message);
    },
    [draft, dispatch, onSent],
  );

  const upload = useCallback(
    async (message: Message) => {
      if (!access || !message.media?.localUri) return;
      const { localUri, kind } = message.media;
      patch(message.id, { pending: true, failed: false, progress: 0 });
      try {
        // A retry after the upload finished only has to send the message.
        const media = message.media.file
          ? message.media
          : await uploadMedia(
              access,
              { ...message.media, uri: localUri, type: kind },
              (progress) => patch(message.id, { progress }),
            );
        picks.current.set(message.id, media.localUri ?? localUri);
        patch(message.id, { media, progress: undefined });
        await dispatch({ ...message, media });
      } catch (error) {
        patch(message.id, {
          pending: false,
          failed: true,
          progress: undefined,
        });
        Toast.quick('Not sent', errorMessage(error));
      }
    },
    [access, dispatch, patch],
  );

  const sendMedia = useCallback(
    async (
      items: MediaSelection[],
      caption: string,
      replyTo: Message | null,
    ) => {
      const drafts = items.map((item, i) =>
        draft(
          {
            // The caption and reply belong to the set, so they go on its first item.
            content: i === 0 ? caption.trim() || null : null,
            replyToId: i === 0 ? replyTo?.id : undefined,
            media: {
              kind: item.type,
              sticker: item.sticker,
              width: item.width,
              height: item.height,
              localUri: item.uri,
            },
          },
          i,
        ),
      );
      setMessages((all) => [
        ...all,
        ...drafts.map((d) => ({ ...d, progress: 0 })),
      ]);
      for (const item of drafts) await upload(item);
    },
    [draft, upload],
  );

  const sendVoice = useCallback(
    (note: VoiceDraft, replyTo: Message | null) => {
      const message = draft({
        content: null,
        replyToId: replyTo?.id,
        media: {
          kind: 'audio',
          duration: note.duration,
          peaks: note.peaks,
          localUri: note.uri,
        },
      });
      setMessages((all) => [...all, { ...message, progress: 0 }]);
      upload(message);
    },
    [draft, upload],
  );

  const retry = useCallback(
    (message: Message) => {
      if (message.media?.localUri) return upload(message);
      patch(message.id, { pending: true, failed: false });
      return dispatch(message);
    },
    [upload, dispatch, patch],
  );

  const discard = useCallback((message: Message) => {
    setMessages((all) => all.filter((m) => m.id !== message.id));
    discardOutgoing(message.id);
  }, []);

  const toggleReaction = useCallback(
    async (messageId: string, emoji: string) => {
      const message = messagesRef.current.find((m) => m.id === messageId);
      if (!message || !room || !access || message.pending || message.failed)
        return;

      const isMine = (r: { senderId: string }) => r.senderId === senderId;
      const before = message.reactions.filter(isMine).map((r) => r.emoji);
      const after = before.includes(emoji)
        ? before.filter((e) => e !== emoji)
        : [...before, emoji];
      const apply = (emojis: string[]) =>
        setMessages((all) =>
          all.map((m) =>
            m.id === messageId
              ? {
                  ...m,
                  reactions: [
                    ...m.reactions.filter((r) => !isMine(r)),
                    ...emojis.map((e) => ({ senderId, emoji: e })),
                  ],
                }
              : m,
          ),
        );

      unconfirmed.current.set(messageId, after);
      apply(after);
      const isLatest = () => unconfirmed.current.get(messageId) === after;
      // One at a time: two requests in flight could arrive in the wrong order.
      const save = async () => {
        if (!isLatest()) return null;
        return api<WireMessage>(
          `/rooms/${room.id}/messages/${messageId}/reactions`,
          {
            method: 'PUT',
            token: access.token,
            body: { body: sealReactions(room, messageId, senderId, after) },
          },
        );
      };
      try {
        const saving = reactionQueue.current.then(save, save);
        reactionQueue.current = saving;
        const wire = await saving;
        if (!wire || !isLatest()) return;
        unconfirmed.current.delete(messageId);
        cache.current.set(messageId, wire);
      } catch (error) {
        if (!isLatest()) return;
        unconfirmed.current.delete(messageId);
        apply(before);
        Toast.quick('Reaction not saved', errorMessage(error));
      }
    },
    [room, access, senderId],
  );

  const byId = useMemo(
    () => new Map(messages.map((m) => [m.id, m])),
    [messages],
  );

  return {
    status,
    room,
    access,
    senderId,
    messages,
    byId,
    online,
    othersTyping,
    onType,
    sendText,
    sendMedia,
    sendVoice,
    retry,
    discard,
    toggleReaction,
  };
}
