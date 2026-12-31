import { randomBytes } from '../crypto';
import { VoiceStyle } from './changer';

/** A number from -1 to 1 that nobody can guess. */
function chance(): number {
  const [a, b] = randomBytes(2);
  return ((a << 8) | b) / 32767.5 - 1;
}

export const VOICES = ['Masked', 'Deep', 'High'] as const;

/**
 * One style for each of the voices. They come out a little different every time, so two
 * notes can't be compared to find out what was changed.
 */
export function newStyles(): VoiceStyle[] {
  // Tried out on English and Nigerian Pidgin. Moving the resonances the other way, up, hides
  // no more and costs twice as many words.
  return [
    {
      pitch: 138 * (1 + 0.12 * chance()),
      melody: 0.3 + 0.08 * chance(),
      size: 0.96 + 0.025 * chance(),
      tilt: -0.14 + 0.05 * chance(),
      breath: 0.12 + 0.04 * chance(),
      detail: 15,
      pace: 1 + 0.05 * chance(),
    },
    {
      pitch: 88 * (1 + 0.07 * chance()),
      melody: 0.65 + 0.1 * chance(),
      size: 0.9 + 0.02 * chance(),
      tilt: 0.06 * chance(),
      breath: 0.08,
      detail: 17,
      pace: 0.99 + 0.03 * chance(),
    },
    {
      pitch: 215 * (1 + 0.07 * chance()),
      melody: 0.75 + 0.1 * chance(),
      size: 1.01 + 0.02 * chance(),
      tilt: -0.1 + 0.05 * chance(),
      breath: 0.12,
      detail: 17,
      pace: 1.01 + 0.03 * chance(),
    },
  ];
}
