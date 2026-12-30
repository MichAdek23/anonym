import { useEffect, useState } from 'react';

/** The current time, refreshed often enough for countdowns shown in minutes. */
export function useNow(every = 10_000): number {
  const [now, setNow] = useState(Date.now);
  useEffect(() => {
    const interval = setInterval(() => setNow(Date.now()), every);
    return () => clearInterval(interval);
  }, [every]);
  return now;
}
