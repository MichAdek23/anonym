import { api, ApiError, WireMessage } from './api';
import { offlineStatus } from './offlineService';
import { getRoom, roomAccess } from './rooms';
import { readJson, updateJson } from './storage';

/**
 * Messages on their way out. They are saved, already encrypted, until the server confirms
 * them, so nothing is lost to a bad connection or a closed app. The server ignores repeats
 * of an id, which makes retrying safe.
 */
export interface OutgoingMessage {
  id: string;
  roomId: string;
  body: string;
  files: string[];
  createdAt: string;
  failed?: boolean;
}

type Outcome = { message: WireMessage } | { failed: ApiError };
type Listener = (roomId: string, id: string, outcome: Outcome) => void;

const KEY = 'outbox_v2';
const listeners = new Set<Listener>();
let running = false;
let again = false;
let retryTimer: ReturnType<typeof setTimeout> | null = null;
let failures = 0;

export function onOutcome(listener: Listener): () => void {
  listeners.add(listener);
  return () => {
    listeners.delete(listener);
  };
}

export async function getOutgoing(roomId: string): Promise<OutgoingMessage[]> {
  return (await readJson<OutgoingMessage[]>(KEY, [])).filter(
    (m) => m.roomId === roomId,
  );
}

export async function queueMessage(message: OutgoingMessage): Promise<void> {
  await updateJson<OutgoingMessage[]>(KEY, [], (all) => [
    ...all.filter((m) => m.id !== message.id),
    message,
  ]);
  flush();
}

export async function discardOutgoing(id: string): Promise<void> {
  await updateJson<OutgoingMessage[]>(KEY, [], (all) =>
    all.filter((m) => m.id !== id),
  );
}

export async function flush(): Promise<void> {
  if (running) {
    again = true;
    return;
  }
  running = true;
  if (retryTimer) clearTimeout(retryTimer);
  retryTimer = null;

  try {
    do {
      again = false;
      const waiting = (await readJson<OutgoingMessage[]>(KEY, [])).filter(
        (m) => !m.failed,
      );
      for (const item of waiting) {
        const room = await getRoom(item.roomId);
        if (!room) {
          await discardOutgoing(item.id);
          continue;
        }
        try {
          const { token } = await roomAccess(room);
          const message = await api<WireMessage>(
            `/rooms/${item.roomId}/messages`,
            {
              method: 'POST',
              token,
              body: { id: item.id, body: item.body, files: item.files },
            },
          );
          failures = 0;
          await discardOutgoing(item.id);
          listeners.forEach((listener) =>
            listener(item.roomId, item.id, { message }),
          );
        } catch (error) {
          if (!(error instanceof ApiError)) throw error;
          if (error.isTemporary) {
            // Stop here to keep the order, and pick up from this message later.
            failures++;
            retryTimer = setTimeout(
              flush,
              Math.min(30_000, 1000 * 2 ** failures),
            );
            return;
          }
          await updateJson<OutgoingMessage[]>(KEY, [], (all) =>
            all.map((m) => (m.id === item.id ? { ...m, failed: true } : m)),
          );
          listeners.forEach((listener) =>
            listener(item.roomId, item.id, { failed: error }),
          );
        }
      }
    } while (again);
  } catch (error) {
    console.error('Could not send waiting messages:', error);
  } finally {
    running = false;
  }
}

offlineStatus.subscribe((online) => {
  if (online) {
    failures = 0;
    flush();
  }
});
