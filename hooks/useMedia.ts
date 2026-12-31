import { createContext, useContext, useEffect, useState } from 'react';
import { Media } from '@/types/chat';
import { openMedia, RoomAccess } from '@/lib/media';

/** Media in a room is encrypted, so showing it takes the room's key. */
export const RoomAccessContext = createContext<RoomAccess | null>(null);

export function useMedia(media: Media | null, enabled = true) {
  const access = useContext(RoomAccessContext);
  const [uri, setUri] = useState<string | null>(media?.localUri ?? null);
  const [failed, setFailed] = useState(false);
  const [attempt, setAttempt] = useState(0);
  const localUri = media?.localUri;
  const fileId = media?.file?.id;

  useEffect(() => {
    if (!media || !access || !enabled) return;
    let current = true;
    setFailed(false);
    openMedia(access, media)
      .then((result) => current && setUri(result))
      .catch((error) => {
        console.warn('Could not open media:', error?.message);
        if (current) setFailed(true);
      });
    return () => {
      current = false;
    };
    // `media` is rebuilt on every update; these are the parts that decide what is shown.
  }, [access, enabled, localUri, fileId, attempt]);

  // A copy on this device can move, for example when a voice note has been sent.
  return {
    uri: localUri ?? uri,
    failed,
    retry: () => setAttempt((n) => n + 1),
  };
}
