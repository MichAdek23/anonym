const MOODS = [
  'Amber',
  'Bold',
  'Calm',
  'Clever',
  'Cosmic',
  'Dusty',
  'Electric',
  'Gentle',
  'Golden',
  'Hidden',
  'Icy',
  'Jolly',
  'Lucky',
  'Mellow',
  'Misty',
  'Neon',
  'Quiet',
  'Rapid',
  'Silver',
  'Sleepy',
  'Solar',
  'Swift',
  'Velvet',
  'Wild',
];

const ANIMALS: [string, string][] = [
  ['Fox', '🦊'],
  ['Panda', '🐼'],
  ['Owl', '🦉'],
  ['Koala', '🐨'],
  ['Tiger', '🐯'],
  ['Frog', '🐸'],
  ['Penguin', '🐧'],
  ['Otter', '🦦'],
  ['Wolf', '🐺'],
  ['Lion', '🦁'],
  ['Turtle', '🐢'],
  ['Octopus', '🐙'],
  ['Whale', '🐳'],
  ['Bee', '🐝'],
  ['Rabbit', '🐰'],
  ['Bear', '🐻'],
  ['Hedgehog', '🦔'],
  ['Sloth', '🦥'],
  ['Flamingo', '🦩'],
  ['Raccoon', '🦝'],
];

const COLORS = [
  '#7cc4ff',
  '#ffb86b',
  '#d9a5ff',
  '#ff9fb0',
  '#6fe0c8',
  '#f0d264',
  '#a8b8ff',
  '#b5e07a',
];

export interface ChatIdentity {
  name: string;
  avatar: string;
  color: string;
}

function hash(input: string): number {
  let h = 2166136261;
  for (let i = 0; i < input.length; i++) {
    h = Math.imul(h ^ input.charCodeAt(i), 16777619);
  }
  h = Math.imul(h ^ (h >>> 15), 2246822507);
  return (h ^ (h >>> 13)) >>> 0;
}

/**
 * A throwaway nickname so people in a group room can be told apart. It is derived
 * on the device from the room and session, so everyone in the room sees the same
 * name, nothing extra is stored, and the name differs from room to room.
 */
export function getChatIdentity(
  roomId: string,
  sessionId: string,
): ChatIdentity {
  const h = hash(`${roomId}:${sessionId}`);
  const [animal, avatar] = ANIMALS[h % ANIMALS.length];
  const mood = MOODS[(h >>> 8) % MOODS.length];
  return {
    name: `${mood} ${animal}`,
    avatar,
    color: COLORS[(h >>> 16) % COLORS.length],
  };
}
