export function parseUTCDate(timestamp: string): Date {
  if (!timestamp.endsWith('Z') && !/[+-]\d{2}:?\d{2}$/.test(timestamp)) {
    return new Date(timestamp + 'Z');
  }
  return new Date(timestamp);
}
