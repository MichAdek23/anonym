export function parseUTCDate(timestamp: string): Date {
  if (!timestamp.endsWith('Z') && !/[+-]\d{2}:?\d{2}$/.test(timestamp)) {
    return new Date(timestamp + 'Z');
  }
  return new Date(timestamp);
}

export function formatClock(timestamp: string): string {
  return parseUTCDate(timestamp).toLocaleTimeString([], {
    hour: 'numeric',
    minute: '2-digit',
  });
}

/** 65000 becomes 1:05. */
export function formatDuration(milliseconds: number): string {
  const seconds = Math.round(milliseconds / 1000);
  return `${Math.floor(seconds / 60)}:${String(seconds % 60).padStart(2, '0')}`;
}

export function isSameDay(a: string, b: string): boolean {
  return parseUTCDate(a).toDateString() === parseUTCDate(b).toDateString();
}

export function formatDayLabel(timestamp: string): string {
  const date = parseUTCDate(timestamp);
  const today = new Date();
  const yesterday = new Date();
  yesterday.setDate(today.getDate() - 1);
  if (date.toDateString() === today.toDateString()) return 'Today';
  if (date.toDateString() === yesterday.toDateString()) return 'Yesterday';
  return date.toLocaleDateString([], {
    weekday: 'long',
    day: 'numeric',
    month: 'short',
  });
}

/** "2d 4h", "3h 20m", "12m". Null once the time has passed. */
export function formatTimeLeft(
  expiresAt: string,
  now = Date.now(),
): string | null {
  const minutes = Math.ceil((parseUTCDate(expiresAt).getTime() - now) / 60000);
  if (minutes <= 0) return null;
  const hours = Math.floor(minutes / 60);
  if (hours >= 24)
    return hours % 24
      ? `${Math.floor(hours / 24)}d ${hours % 24}h`
      : `${hours / 24}d`;
  if (hours > 0)
    return minutes % 60 ? `${hours}h ${minutes % 60}m` : `${hours}h`;
  return `${minutes}m`;
}
