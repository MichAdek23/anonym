import {
  EncryptedFile,
  Media,
  MediaKind,
  Message,
  Reaction,
  SavedRoom,
} from '@/types/chat';
import { WireMessage } from './api';
import { openJson, sealJson } from './crypto';

/** What is inside an encrypted message. Short names keep the padded size small. */
interface Payload {
  t?: string;
  r?: string;
  m?: {
    k: MediaKind;
    w?: number;
    h?: number;
    s?: 1;
    f?: EncryptedFile;
  };
}

type RoomKey = Pick<SavedRoom, 'id' | 'key'>;

const messageContext = (roomId: string, id: string, senderId: string) =>
  `message:${roomId}:${id}:${senderId}`;
const reactionContext = (roomId: string, id: string, senderId: string) =>
  `reaction:${roomId}:${id}:${senderId}`;

export function sealMessage(room: RoomKey, message: Message): string {
  const { content, replyToId, media } = message;
  const payload: Payload = {
    ...(content && { t: content }),
    ...(replyToId && { r: replyToId }),
    ...(media && {
      m: {
        k: media.kind,
        w: media.width,
        h: media.height,
        s: media.sticker ? 1 : undefined,
        f: media.file,
      },
    }),
  };
  return sealJson(
    payload,
    room.key,
    messageContext(room.id, message.id, message.senderId),
  );
}

function readMedia(m: Payload['m']): Media | null {
  if (!m?.f) return null;
  const kind = m.k === 'video' ? 'video' : 'image';
  return {
    kind,
    width: Number(m.w) || undefined,
    height: Number(m.h) || undefined,
    sticker: kind === 'image' && m.s === 1,
    file: m.f,
  };
}

export function sealReactions(
  room: RoomKey,
  messageId: string,
  senderId: string,
  emojis: string[],
): string | null {
  if (emojis.length === 0) return null;
  return sealJson(
    emojis,
    room.key,
    reactionContext(room.id, messageId, senderId),
  );
}

export function openMessage(room: RoomKey, wire: WireMessage): Message {
  const payload = openJson<Payload>(
    wire.body,
    room.key,
    messageContext(room.id, wire.id, wire.sender),
  );
  const reactions = Object.entries(wire.reactions).flatMap(
    ([senderId, sealed]): Reaction[] => {
      const emojis = openJson<string[]>(
        sealed,
        room.key,
        reactionContext(room.id, wire.id, senderId),
      );
      if (!Array.isArray(emojis)) return [];
      return emojis
        .slice(0, 20)
        .map((emoji) => ({ senderId, emoji: String(emoji).slice(0, 16) }));
    },
  );
  return {
    id: wire.id,
    roomId: room.id,
    place: wire.place,
    senderId: wire.sender,
    content: payload
      ? (payload.t ?? null)
      : 'This message couldn’t be decrypted.',
    media: readMedia(payload?.m),
    replyToId: payload?.r,
    createdAt: wire.createdAt,
    reactions,
  };
}
