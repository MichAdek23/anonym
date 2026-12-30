import AsyncStorage from '@react-native-async-storage/async-storage';
import { SavedLink, SavedRoom } from '@/types/chat';
import { api, WireLink, WireRoom, ApiError } from './api';
import {
  deriveConversationKey,
  deriveFromCode,
  deriveToken,
  generateCode,
  openJson,
  randomBytes,
  randomId,
  sealJson,
  senderIdFor,
} from './crypto';
import { deleteRoomMedia } from './media';
import { removeAllStickers } from './stickers';
import { readJson, updateJson, writeJson } from './storage';

/** Rooms and DM links this device can open. They exist nowhere else. */

const SECRET = 'device_secret';
const ROOMS = 'rooms_v2';
const LINKS = 'links_v2';
const inboxKey = (linkId: string) => `inbox_v2:${linkId}`;
export const cacheKey = (roomId: string) => `messages_v2:${roomId}`;

let secret: Promise<string> | null = null;

function deviceSecret(): Promise<string> {
  secret ??= (async () => {
    const saved = await AsyncStorage.getItem(SECRET);
    if (saved) return saved;
    const created = Array.from(randomBytes(32), (b) =>
      b.toString(16).padStart(2, '0'),
    ).join('');
    await AsyncStorage.setItem(SECRET, created);
    return created;
  })();
  return secret;
}

const linkToken = async (linkId: string) =>
  deriveToken(await deviceSecret(), `link:${linkId}`);

export async function roomAccess(
  room: Pick<SavedRoom, 'id' | 'linkId' | 'isLinkOwner'>,
) {
  const token =
    room.isLinkOwner && room.linkId
      ? await linkToken(room.linkId)
      : deriveToken(await deviceSecret(), `room:${room.id}`);
  return { token, senderId: senderIdFor(token) };
}

const isLive = (item: { expiresAt: string }) =>
  new Date(item.expiresAt).getTime() > Date.now();

/* ---------- Saved rooms ---------- */

export async function getRooms(): Promise<SavedRoom[]> {
  return (await readJson<SavedRoom[]>(ROOMS, [])).filter(isLive);
}

export async function getRoom(id: string): Promise<SavedRoom | null> {
  return (await getRooms()).find((room) => room.id === id) ?? null;
}

async function saveRoom(room: SavedRoom): Promise<SavedRoom> {
  const rooms = await updateJson<SavedRoom[]>(ROOMS, [], (all) => {
    const known = all.find((r) => r.id === room.id);
    return [
      { ...room, readCount: known?.readCount ?? room.readCount },
      ...all.filter((r) => r.id !== room.id),
    ];
  });
  return rooms[0];
}

export async function markRead(id: string, count: number): Promise<void> {
  await updateJson<SavedRoom[]>(ROOMS, [], (all) =>
    all.map((room) => (room.id === id ? { ...room, readCount: count } : room)),
  );
}

export async function changeRoom(
  id: string,
  changes: Partial<SavedRoom>,
): Promise<void> {
  await updateJson<SavedRoom[]>(ROOMS, [], (all) =>
    all.map((room) => (room.id === id ? { ...room, ...changes } : room)),
  );
}

/** Removes the key, the cached messages and the media of a room from this device. */
export async function forgetRoom(id: string): Promise<void> {
  await updateJson<SavedRoom[]>(ROOMS, [], (all) =>
    all.filter((room) => room.id !== id),
  );
  await AsyncStorage.removeItem(cacheKey(id)).catch(() => {});
  await deleteRoomMedia(id);
}

/** Self-destruction on this device, to match the server's. */
export async function forgetExpired(): Promise<void> {
  const rooms = await readJson<SavedRoom[]>(ROOMS, []);
  for (const room of rooms) if (!isLive(room)) await forgetRoom(room.id);
  for (const link of await readJson<SavedLink[]>(LINKS, []))
    if (!isLive(link)) await AsyncStorage.removeItem(inboxKey(link.id));
  await updateJson<SavedLink[]>(LINKS, [], (all) => all.filter(isLive));
}

/** Forgets every room, link and unsent message, and this device's identity with them. */
export async function eraseEverything(): Promise<void> {
  for (const room of await readJson<SavedRoom[]>(ROOMS, []))
    await deleteRoomMedia(room.id);
  await removeAllStickers();
  await AsyncStorage.clear();
  secret = null;
}

/* ---------- Group rooms ---------- */

const groupRoom = (code: string, key: string, room: WireRoom): SavedRoom => ({
  id: room.id,
  key,
  kind: 'group',
  code,
  expiresAt: room.expiresAt,
  readCount: 0,
});

export async function createRoom(hours: number): Promise<SavedRoom> {
  const code = generateCode();
  const { id, key } = deriveFromCode(code, 'room');
  const { token } = await roomAccess({ id });
  const room = await api<WireRoom>('/rooms', {
    method: 'POST',
    token,
    body: { id, hours },
  });
  return saveRoom(groupRoom(code, key, room));
}

export async function joinRoom(code: string): Promise<SavedRoom> {
  const { id, key } = deriveFromCode(code, 'room');
  const { token } = await roomAccess({ id });
  return saveRoom(
    groupRoom(code, key, await api<WireRoom>(`/rooms/${id}`, { token })),
  );
}

export async function fetchRoom(room: SavedRoom): Promise<WireRoom> {
  const { token } = await roomAccess(room);
  return api<WireRoom>(`/rooms/${room.id}`, { token });
}

/* ---------- DM links ---------- */

const nameContext = (linkId: string) => `link-name:${linkId}`;

export const getLinks = async () =>
  (await readJson<SavedLink[]>(LINKS, [])).filter(isLive);

export async function createLink(
  name: string,
  hours: number,
): Promise<SavedLink> {
  const code = generateCode();
  const { id, key } = deriveFromCode(code, 'link');
  const wire = await api<WireLink>('/links', {
    method: 'POST',
    token: await linkToken(id),
    body: {
      id,
      hours,
      name: name ? sealJson(name, key, nameContext(id)) : null,
    },
  });
  const link: SavedLink = {
    id,
    code,
    key,
    name: name || null,
    active: true,
    expiresAt: wire.expiresAt,
  };
  await updateJson<SavedLink[]>(LINKS, [], (all) => [link, ...all]);
  return link;
}

export async function setLinkActive(
  id: string,
  active: boolean,
): Promise<void> {
  await api(`/links/${id}`, {
    method: 'PATCH',
    token: await linkToken(id),
    body: { active },
  });
  await updateJson<SavedLink[]>(LINKS, [], (all) =>
    all.map((link) => (link.id === id ? { ...link, active } : link)),
  );
}

export interface OpenedLink {
  id: string;
  key: string;
  name: string | null;
  hours: number;
  active: boolean;
  expiresAt: string;
  isOwn: boolean;
  /** The conversation this device already has through the link. */
  existing: SavedRoom | null;
}

export async function openLink(code: string): Promise<OpenedLink> {
  const { id, key } = deriveFromCode(code, 'link');
  const wire = await api<WireLink>(`/links/${id}`);
  const [links, rooms] = await Promise.all([getLinks(), getRooms()]);
  return {
    id,
    key,
    name: wire.name && openJson<string>(wire.name, key, nameContext(id)),
    hours: wire.hours,
    active: wire.active,
    expiresAt: wire.expiresAt,
    isOwn: links.some((link) => link.id === id),
    existing:
      rooms.find((room) => room.linkId === id && !room.isLinkOwner) ?? null,
  };
}

export async function startConversation(link: OpenedLink): Promise<SavedRoom> {
  if (link.existing) return link.existing;
  const id = randomId();
  const { token } = await roomAccess({ id });
  const room = await api<WireRoom>(`/links/${link.id}/rooms`, {
    method: 'POST',
    token,
    body: { id },
  });
  return saveRoom({
    id,
    key: deriveConversationKey(link.key, id),
    kind: 'dm',
    title: link.name ?? undefined,
    linkId: link.id,
    expiresAt: room.expiresAt,
    readCount: 0,
  });
}

export async function fetchConversations(link: SavedLink) {
  type Inbox = { link: WireLink; rooms: WireRoom[] };
  try {
    const inbox = await api<Inbox>(`/links/${link.id}/rooms`, {
      token: await linkToken(link.id),
    });
    await writeJson(inboxKey(link.id), inbox);
    return inbox;
  } catch (error) {
    // Without a connection, show the list as it was last seen.
    const saved = await readJson<Inbox | null>(inboxKey(link.id), null);
    if (!saved || !(error instanceof ApiError) || error.status !== 0)
      throw error;
    return { ...saved, rooms: saved.rooms.filter(isLive) };
  }
}

/** Lets the link's owner open one of its conversations. */
export async function openConversation(
  link: SavedLink,
  room: WireRoom,
): Promise<SavedRoom> {
  return saveRoom({
    id: room.id,
    key: deriveConversationKey(link.key, room.id),
    kind: 'dm',
    title: link.name ?? undefined,
    linkId: link.id,
    isLinkOwner: true,
    expiresAt: room.expiresAt,
    readCount: 0,
  });
}
