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
    d?: number;
    p?: string;
    f?: EncryptedFile;
  };
}

const OLD_APP_TEXT = 'Voice note. Update Manonym to listen to it.';

type RoomKey = Pick<SavedRoom, 'id' | 'key'>;

const messageContext = (roomId: string, id: string, senderId: string) =>
  `message:${roomId}:${id}:${senderId}`;
const reactionContext = (roomId: string, id: string, senderId: string) =>
  `reaction:${roomId}:${id}:${senderId}`;

export function sealMessage(room: RoomKey, message: Message): string {
  const { content, replyToId, media } = message;
  // Apps from before voice notes can't show one. They show this text, which others leave out.
  const text = media?.kind === 'audio' ? OLD_APP_TEXT : content;
  const payload: Payload = {
    ...(text && { t: text }),
    ...(replyToId && { r: replyToId }),
    ...(media && {
      m: {
        k: media.kind,
        w: media.width,
        h: media.height,
        s: media.sticker ? 1 : undefined,
        d: media.duration,
        p: media.peaks,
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
  if (m.k === 'audio') {
    return {
      kind: 'audio',
      duration: Math.min(600_000, Math.max(0, Number(m.d) || 0)),
      peaks: String(m.p ?? '')
        .replace(/\D/g, '')
        .slice(0, 60),
      file: m.f,
    };
  }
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
  const media = readMedia(payload?.m);
  return {
    id: wire.id,
    roomId: room.id,
    place: wire.place,
    senderId: wire.sender,
    content: !payload
      ? 'This message couldn’t be decrypted.'
      : media?.kind === 'audio'
        ? null
        : (payload.t ?? null),
    media,
    replyToId: payload?.r,
    createdAt: wire.createdAt,
    reactions,
  };
}
