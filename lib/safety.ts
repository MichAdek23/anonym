import AsyncStorage from '@react-native-async-storage/async-storage';
import { Message, SavedRoom } from '@/types/chat';
import { api } from './api';
import { changeRoom, forgetRoom } from './rooms';
import { readJson, updateJson } from './storage';

/* ---------- Blocking: known only to this device ---------- */

const BLOCKED_CHATS = 'blocked_chats';
interface BlockedChat {
  id: string;
  expiresAt: string;
}

/** Hides everything one person writes in a group room. */
export const setBlocked = (room: SavedRoom, blocked: string[]) =>
  changeRoom(room.id, { blocked });

/** A private chat has nobody else in it, so blocking removes the whole chat. */
export async function blockChat(room: SavedRoom): Promise<void> {
  const now = new Date().toISOString();
  await updateJson<BlockedChat[]>(BLOCKED_CHATS, [], (all) => [
    ...all.filter((chat) => chat.expiresAt > now),
    { id: room.id, expiresAt: room.expiresAt },
  ]);
  await forgetRoom(room.id);
}

export async function getBlockedChats(): Promise<Set<string>> {
  const all = await readJson<BlockedChat[]>(BLOCKED_CHATS, []);
  return new Set(all.map((chat) => chat.id));
}

/** The room as this person sees it, without anyone they blocked. */
export function withoutBlocked(
  messages: Message[],
  blocked: string[],
): Message[] {
  if (blocked.length === 0) return messages;
  return messages
    .filter((message) => !blocked.includes(message.senderId))
    .map((message) =>
      message.reactions.some((r) => blocked.includes(r.senderId))
        ? {
            ...message,
            reactions: message.reactions.filter(
              (r) => !blocked.includes(r.senderId),
            ),
          }
        : message,
    );
}

/* ---------- Reporting ---------- */

export const REPORT_REASONS = [
  { id: 'harassment', label: 'Bullying, threats or hate' },
  { id: 'child_safety', label: 'Harm to a child' },
  { id: 'sexual', label: 'Unwanted sexual content' },
  { id: 'violence', label: 'Violence or self-harm' },
  { id: 'illegal', label: 'Something illegal or a scam' },
  { id: 'spam', label: 'Spam' },
] as const;
export type ReportReason = (typeof REPORT_REASONS)[number]['id'];

/** Sent without the member token, so the server can't tell which member reported. */
export async function report(
  room: SavedRoom,
  message: Message,
  reason: ReportReason,
): Promise<void> {
  const kind = message.media?.sticker
    ? 'sticker'
    : (message.media?.kind ?? 'text');
  await api('/reports', {
    method: 'POST',
    body: { room: room.id, reason, kind, text: message.content ?? '' },
  });
}

/* ---------- Terms ---------- */

const ACCEPTED = 'terms_accepted_18';
export const acceptTerms = () => AsyncStorage.setItem(ACCEPTED, '1');
export const hasAcceptedTerms = async () =>
  (await AsyncStorage.getItem(ACCEPTED).catch(() => null)) === '1';
