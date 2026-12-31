import { SAMPLE_RATE } from './changer';

/**
 * How a voice note travels: IMA ADPCM, which stores each sample in 4 bits instead of 16.
 * Every phone and browser plays the WAV it is turned back into.
 *
 * "MNV1", the number of samples (4 bytes), then two samples to a byte.
 */
export const VOICE_MIME = 'audio/x-manonym-voice';
const HEADER = 8;
const WAV_HEADER = 44;
const MAGIC = [0x4d, 0x4e, 0x56, 0x31];
/** Samples worked through before the screen gets a turn. */
const SLICE = 60_000;

const INDEX = [-1, -1, -1, -1, 2, 4, 6, 8];
const STEPS = Int32Array.from({ length: 89 }, (_, i) =>
  i < 88 ? stepSize(i) : 32767,
);

/** The standard table grows by a tenth each time, rounded as in the specification. */
function stepSize(index: number): number {
  const table =
    '7 8 9 10 11 12 13 14 16 17 19 21 23 25 28 31 34 37 41 45 50 55 60 66 73 80 88 97 107 118 130 143 157 173 190 209 230 253 279 307 337 371 408 449 494 544 598 658 724 796 876 963 1060 1166 1282 1411 1552 1707 1878 2066 2272 2499 2749 3024 3327 3660 4026 4428 4871 5358 5894 6484 7132 7845 8630 9493 10442 11487 12635 13899 15289 16818 18500 20350 22385 24623 27086 29794';
  return Number(table.split(' ')[index]);
}

const breathe = () => new Promise((resolve) => setTimeout(resolve, 0));

const wavSamples = (wav: Uint8Array) => {
  const bytes = wav.slice(WAV_HEADER);
  return new Int16Array(bytes.buffer, 0, bytes.length >> 1);
};

export async function encodeVoice(wav: Uint8Array): Promise<Uint8Array> {
  const samples = wavSamples(wav);
  const out = new Uint8Array(HEADER + ((samples.length + 1) >> 1));
  out.set(MAGIC);
  new DataView(out.buffer).setUint32(4, samples.length, true);
  let value = 0;
  let index = 0;
  for (let n = 0; n < samples.length; n++) {
    if (n % SLICE === SLICE - 1) await breathe();
    const step = STEPS[index];
    let difference = samples[n] - value;
    let code = 0;
    if (difference < 0) {
      code = 8;
      difference = -difference;
    }
    let change = step >> 3;
    if (difference >= step) {
      code |= 4;
      difference -= step;
      change += step;
    }
    if (difference >= step >> 1) {
      code |= 2;
      difference -= step >> 1;
      change += step >> 1;
    }
    if (difference >= step >> 2) {
      code |= 1;
      change += step >> 2;
    }
    value += code & 8 ? -change : change;
    value = value > 32767 ? 32767 : value < -32768 ? -32768 : value;
    index += INDEX[code & 7];
    index = index < 0 ? 0 : index > 88 ? 88 : index;
    out[HEADER + (n >> 1)] |= n & 1 ? code << 4 : code;
  }
  return out;
}

export async function decodeVoice(data: Uint8Array): Promise<Uint8Array> {
  if (data.length < HEADER || MAGIC.some((byte, i) => data[i] !== byte))
    throw new Error('Not a voice note');
  const view = new DataView(data.buffer, data.byteOffset, data.byteLength);
  // Never more than the data holds, whatever the header says.
  const length = Math.min(view.getUint32(4, true), (data.length - HEADER) * 2);
  const samples = new Int16Array(length);
  let value = 0;
  let index = 0;
  for (let n = 0; n < length; n++) {
    if (n % SLICE === SLICE - 1) await breathe();
    const byte = data[HEADER + (n >> 1)];
    const code = n & 1 ? byte >> 4 : byte & 15;
    const step = STEPS[index];
    let change = step >> 3;
    if (code & 4) change += step;
    if (code & 2) change += step >> 1;
    if (code & 1) change += step >> 2;
    value += code & 8 ? -change : change;
    value = value > 32767 ? 32767 : value < -32768 ? -32768 : value;
    index += INDEX[code & 7];
    index = index < 0 ? 0 : index > 88 ? 88 : index;
    samples[n] = value;
  }
  return toWav(samples);
}

export function toWav(samples: Int16Array): Uint8Array {
  const size = samples.length * 2;
  const wav = new Uint8Array(WAV_HEADER + size);
  const view = new DataView(wav.buffer);
  const text = (at: number, value: string) =>
    [...value].forEach((char, i) => view.setUint8(at + i, char.charCodeAt(0)));
  text(0, 'RIFF');
  view.setUint32(4, 36 + size, true);
  text(8, 'WAVEfmt ');
  view.setUint32(16, 16, true);
  view.setUint16(20, 1, true);
  view.setUint16(22, 1, true);
  view.setUint32(24, SAMPLE_RATE, true);
  view.setUint32(28, SAMPLE_RATE * 2, true);
  view.setUint16(32, 2, true);
  view.setUint16(34, 16, true);
  text(36, 'data');
  view.setUint32(40, size, true);
  wav.set(new Uint8Array(samples.buffer, samples.byteOffset, size), WAV_HEADER);
  return wav;
}

export const wavDuration = (wav: Uint8Array) =>
  Math.round(((wav.length - WAV_HEADER) / 2 / SAMPLE_RATE) * 1000);

export const PEAKS = 36;

/** How loud the note is along the way, as digits from 0 to 9, to draw it with. */
export function wavPeaks(wav: Uint8Array): string {
  const samples = wavSamples(wav);
  const loudness = Array.from({ length: PEAKS }, (_, i) => {
    const from = Math.floor((i * samples.length) / PEAKS);
    const to = Math.floor(((i + 1) * samples.length) / PEAKS);
    const skip = Math.max(1, (to - from) >> 7);
    let power = 0;
    let count = 0;
    for (let n = from; n < to; n += skip, count++) power += samples[n] ** 2;
    return Math.sqrt(power / Math.max(1, count));
  });
  const most = Math.max(200, ...loudness);
  return loudness
    .map((x) => Math.min(9, Math.round((x / most) ** 0.7 * 9)))
    .join('');
}
