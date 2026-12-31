import { useCallback, useEffect, useRef } from 'react';
import { api } from '@/lib/api';
import { RoomAccess } from '@/lib/media';

/** The server forgets after 7 seconds, so it is told again a little sooner than that. */
const REPEAT = 4000;

/** Tells the other person in a private chat that this one is writing. */
export function useTyping(access: RoomAccess | null, enabled: boolean) {
  const toldAt = useRef(0);

  const tell = useCallback(
    (typing: boolean) => {
      if (!access) return;
      // Only a nicety: when it doesn't get through, nothing needs to happen.
      api(`/rooms/${access.id}/typing`, {
        method: 'PUT',
        token: access.token,
        body: { typing },
        timeout: 5000,
      }).catch(() => {});
    },
    [access],
  );

  const onType = useCallback(
    (hasText: boolean) => {
      if (!enabled) return;
      const now = Date.now();
      if (hasText && now - toldAt.current > REPEAT) {
        toldAt.current = now;
        tell(true);
      } else if (!hasText && toldAt.current) {
        toldAt.current = 0;
        tell(false);
      }
    },
    [enabled, tell],
  );

  /** Sending a message ends it on the server as well, so there is nothing to tell. */
  const onSent = useCallback(() => {
    toldAt.current = 0;
  }, []);

  useEffect(
    () => () => {
      if (toldAt.current) tell(false);
      toldAt.current = 0;
    },
    [tell],
  );

  return { onType, onSent };
}
