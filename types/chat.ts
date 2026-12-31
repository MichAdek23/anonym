export type MediaKind = 'image' | 'video' | 'audio';

/** An encrypted upload. Only people with the room key can turn it back into a picture. */
export interface EncryptedFile {
  id: string;
  chunks: number;
  mime: string;
  size: number;
}

export interface Media {
  kind: MediaKind;
  width?: number;
  height?: number;
  /** The encrypted upload. Missing until this device has finished sending it. */
  file?: EncryptedFile;
  /** Shown small and without a bubble, with its background left see-through. */
  sticker?: boolean;
  /** Voice notes: length in milliseconds, and loudness as digits from 0 to 9. */
  duration?: number;
  peaks?: string;
  /** On-device copy of something this device just sent. */
  localUri?: string;
}

export interface Reaction {
  senderId: string;
  emoji: string;
}

export interface Message {
  id: string;
  roomId: string;
  /** Position in the room, starting at 1. 0 until the server has it. */
  place: number;
  senderId: string;
  content: string | null;
  media: Media | null;
  replyToId?: string;
  createdAt: string;
  reactions: Reaction[];
  /** Waiting to reach the server. */
  pending?: boolean;
  /** 0 to 1 while media uploads. */
  progress?: number;
  failed?: boolean;
}

/** A room this device can open. Everything secret about it lives only here. */
export interface SavedRoom {
  id: string;
  key: string;
  kind: 'group' | 'dm';
  /** Group rooms only: the code people join with. */
  code?: string;
  title?: string;
  linkId?: string;
  /** This device owns the DM link the conversation came through. */
  isLinkOwner?: boolean;
  expiresAt: string;
  /** Messages already seen, compared with the room's total to count unread ones. */
  /** People in a group room this device doesn't want to see. */
  blocked?: string[];
  readCount: number;
}

export interface SavedLink {
  id: string;
  code: string;
  key: string;
  name: string | null;
  active: boolean;
  expiresAt: string;
}
