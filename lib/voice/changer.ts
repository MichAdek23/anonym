/**
 * Speaks a recording again with an invented voice.
 *
 * Shifting the pitch of a voice can be undone. This keeps only what is needed to
 * understand the words: 100 times a second it notes the shape of the mouth (as a filter),
 * the loudness and the melody, and throws the sound itself away. A new sound is then made
 * from those notes: with another pitch, with the resonances of the head and throat moved,
 * and with the speaker's own average pitch taken out. The details that make a voice
 * recognisable, such as its timbre and roughness, never reach the result.
 *
 * It works through the sound as it arrives, so the original is never kept.
 */

export const SAMPLE_RATE = 16000;

const HOP = 160; // 10 ms
const WINDOW = 480; // 30 ms
const ORDER = 18;
const BINS = 96;
const PRE_EMPHASIS = 0.95;

const NEUTRAL_PITCH = Math.log2(155);
const PITCH_STEP = 4; // the pitch is looked for at 4 kHz
const PITCH_WINDOW = 160; // 40 ms at 4 kHz
const MIN_LAG = 9; // 440 Hz
const MAX_LAG = 66; // 60 Hz

export interface VoiceStyle {
  /** Average pitch in Hz. */
  pitch: number;
  /** How much of the speaker's melody to keep, from 0 (a flat robot) to 1. */
  melody: number;
  /** Above 1 sounds like a smaller head, below 1 like a bigger one. */
  size: number;
  /** Moves low and high resonances by different amounts. */
  tilt: number;
  /** 0 to 1: how breathy the voice is. */
  breath: number;
  /** Up to 18: how finely the shape of the mouth is followed. Less hides more. */
  detail: number;
  /** Above 1 speaks faster. */
  pace: number;
}

/** What is left of 10 ms of speech. */
interface Frame {
  envelope: Float32Array;
  gain: number;
  pitch: number; // 0 when there is none, as in "s"
  voicing: number;
}

const COS = Array.from({ length: BINS }, (_, bin) =>
  Float32Array.from({ length: ORDER + 1 }, (_, lag) =>
    Math.cos((Math.PI * (bin + 0.5) * lag) / BINS),
  ),
);
const SIN = Array.from({ length: BINS }, (_, bin) =>
  Float32Array.from({ length: ORDER + 1 }, (_, lag) =>
    Math.sin((Math.PI * (bin + 0.5) * lag) / BINS),
  ),
);
const HANN = Float32Array.from(
  { length: WINDOW },
  (_, i) => 0.5 - 0.5 * Math.cos((2 * Math.PI * (i + 0.5)) / WINDOW),
);

/**
 * The tone colour of an average voice, as the first terms of a cosine series over the
 * spectrum. Each speaker's own colour is swapped for this one.
 */
const AVERAGE = [0, 1.33, -0.76, 0.43, -0.15, 0.69, 0, 0.32];
const AVERAGE_TONE = Float32Array.from({ length: BINS }, (_, bin) =>
  AVERAGE.reduce(
    (sum, c, i) => sum + c * Math.cos((Math.PI * (bin + 0.5) * i) / BINS),
    0,
  ),
);

/** Levinson-Durbin. Returns the prediction error; fills in filter and reflection values. */
function solve(
  r: Float32Array,
  a: Float32Array,
  k: Float32Array,
  order = ORDER,
): number {
  let error = r[0];
  a.fill(0);
  a[0] = 1;
  const previous = new Float32Array(ORDER + 1);
  for (let i = 1; i <= order; i++) {
    let sum = r[i];
    for (let j = 1; j < i; j++) sum += a[j] * r[i - j];
    const reflection = error > 0 ? -sum / error : 0;
    k[i - 1] = reflection;
    previous.set(a);
    for (let j = 1; j < i; j++)
      a[j] = previous[j] + reflection * previous[i - j];
    a[i] = reflection;
    error *= 1 - reflection * reflection;
  }
  return error;
}

/** Listens: turns sound into frames. */
class Analyser {
  private buffer = new Float32Array(WINDOW);
  private filled = 0;
  private low = new Float32Array(PITCH_WINDOW + MAX_LAG);
  private last = 0;
  private smooth = [0, 0, 0, 0];
  private noise = 1e-7;

  push(input: Float32Array, out: Frame[]): void {
    for (let i = 0; i < input.length; i++) {
      this.buffer[WINDOW - HOP + this.filled] = input[i];
      if (++this.filled < HOP) continue;
      out.push(this.frame());
      this.buffer.copyWithin(0, HOP);
      this.filled = 0;
    }
  }

  private frame(): Frame {
    const { buffer } = this;

    // A rough low-pass before looking for the pitch.
    const added = HOP / PITCH_STEP;
    this.low.copyWithin(0, added);
    const s = this.smooth;
    for (let i = 0, at = this.low.length - added; i < HOP; i++) {
      s[0] += 0.28 * (buffer[WINDOW - HOP + i] - s[0]);
      s[1] += 0.28 * (s[0] - s[1]);
      s[2] += 0.28 * (s[1] - s[2]);
      s[3] += 0.006 * (s[2] - s[3]); // takes out rumble
      if (i % PITCH_STEP === PITCH_STEP - 1) this.low[at++] = s[2] - s[3];
    }

    const r = new Float32Array(ORDER + 1);
    const shaped = new Float32Array(WINDOW);
    let before = this.last;
    let energy = 0;
    for (let i = 0; i < WINDOW; i++) {
      const x = buffer[i];
      shaped[i] = (x - PRE_EMPHASIS * before) * HANN[i];
      energy += x * x;
      before = x;
    }
    this.last = buffer[HOP - 1];
    energy /= WINDOW;
    for (let lag = 0; lag <= ORDER; lag++) {
      let sum = 0;
      for (let i = lag; i < WINDOW; i++) sum += shaped[i] * shaped[i - lag];
      r[lag] = sum;
    }
    r[0] = r[0] * 1.0005 + 1e-6;

    // Quiet background sound is let go, as it would only become a hiss.
    this.noise =
      energy < this.noise
        ? energy * 0.3 + this.noise * 0.7
        : this.noise * 1.004;
    const loud = energy / (this.noise * 4 + 2e-7);
    const gate = loud >= 1 ? 1 : loud * loud;

    const a = new Float32Array(ORDER + 1);
    const error = solve(r, a, new Float32Array(ORDER));
    const envelope = new Float32Array(BINS);
    for (let bin = 0; bin < BINS; bin++) {
      let re = 0;
      let im = 0;
      for (let j = 0; j <= ORDER; j++) {
        re += a[j] * COS[bin][j];
        im += a[j] * SIN[bin][j];
      }
      envelope[bin] = error / (re * re + im * im + 1e-9);
    }
    const { pitch, voicing } = this.findPitch();
    return { envelope, gain: gate, pitch, voicing };
  }

  private findPitch() {
    const { low } = this;
    const scores = new Float32Array(MAX_LAG + 2);
    let best = 0;
    const end = low.length;
    let own = 1e-9;
    for (let i = end - PITCH_WINDOW; i < end; i++) own += low[i] * low[i];
    for (let lag = MIN_LAG - 1; lag <= MAX_LAG; lag++) {
      let cross = 0;
      let other = 1e-9;
      for (let i = end - PITCH_WINDOW; i < end; i++) {
        const y = low[i - lag];
        cross += low[i] * y;
        other += y * y;
      }
      scores[lag] = cross / Math.sqrt(own * other);
      if (lag >= MIN_LAG && scores[lag] > best) best = scores[lag];
    }
    if (best < 0.45) return { pitch: 0, voicing: best };
    // The first strong peak; later ones are multiples of it.
    for (let lag = MIN_LAG; lag < MAX_LAG; lag++) {
      const y = scores[lag];
      if (y < best * 0.88 || y < scores[lag - 1] || y < scores[lag + 1])
        continue;
      const bend = scores[lag - 1] - 2 * y + scores[lag + 1];
      const shift =
        bend < 0 ? (0.5 * (scores[lag - 1] - scores[lag + 1])) / bend : 0;
      return { pitch: SAMPLE_RATE / PITCH_STEP / (lag + shift), voicing: y };
    }
    return { pitch: 0, voicing: best };
  }
}

/**
 * One push of the vocal cords. All tones are equally loud in it, but the high ones come a
 * little later than the low ones, so it doesn't sound like a click.
 */
const PULSE_LENGTH = 64;
const PULSE = Float32Array.from({ length: PULSE_LENGTH }, (_, n) => {
  let sum = 0;
  for (let tone = 1; tone < PULSE_LENGTH / 2; tone++) {
    const delay = 12 + (tone * 14) / (PULSE_LENGTH / 2);
    sum += Math.cos((2 * Math.PI * tone * (n - delay)) / PULSE_LENGTH);
  }
  return sum;
});
{
  let power = 0;
  for (const x of PULSE) power += x * x;
  for (let i = 0; i < PULSE_LENGTH; i++) PULSE[i] /= Math.sqrt(power);
}

/** Speaks: turns frames into sound. */
class Speaker {
  private k = new Float32Array(ORDER);
  private state = new Float32Array(ORDER + 1);
  private gain = 0;
  private phase = 0;
  private period = 100;
  private pulses: { at: number; size: number }[] = [];
  private melody = 0;
  private mean = 0;
  private weight = 0;
  private voicing = 0;
  private lastNoise = 0;
  private deEmphasis = 0;
  private seed = 1;
  /** The speaker's own tone colour, found out along the way. */
  private tone = AVERAGE_TONE.slice();
  private heard = 40;
  private owed = 0;
  private style: VoiceStyle;

  constructor(style: VoiceStyle) {
    this.style = style;
  }

  /**
   * Where in the original a part of the new voice's spectrum comes from. People with high
   * voices mostly have small heads, so the speaker's pitch tells how far to go to end up
   * at about the same size for everyone.
   */
  private origin(bin: number): number {
    const { size, tilt } = this.style;
    const own =
      this.weight > 20 ? 2 ** (0.45 * (this.mean - NEUTRAL_PITCH)) : 1;
    const at = (bin + 0.5) / BINS;
    const scale = (size / own) * (1 + tilt * (0.5 - at));
    return Math.min(BINS - 1.001, Math.max(0, (at / scale) * BINS - 0.5));
  }

  private random() {
    this.seed = (Math.imul(this.seed, 1664525) + 1013904223) | 0;
    return this.seed / 2147483648;
  }

  /** Adds the sound of one frame to `out` from `start` on and returns where it ends. */
  speak(frame: Frame, out: Float32Array, start: number): number {
    const { style, k, state } = this;
    const envelope = this.recolour(frame);
    this.owed += HOP / style.pace;
    const length = this.owed | 0;
    this.owed -= length;

    const r = new Float32Array(ORDER + 1);
    for (let bin = 0; bin < BINS; bin++) {
      const from = this.origin(bin);
      const i = from | 0;
      const value = envelope[i] + (envelope[i + 1] - envelope[i]) * (from - i);
      const cos = COS[bin];
      for (let lag = 0; lag <= ORDER; lag++) r[lag] += value * cos[lag];
    }
    for (let lag = 0; lag <= ORDER; lag++) r[lag] /= BINS;
    r[0] = r[0] * 1.0005 + 1e-9;
    const target = new Float32Array(ORDER);
    const error = solve(r, new Float32Array(ORDER + 1), target, style.detail);
    // HANN carries 3/8 of the power of the sound it was laid over.
    const gain = frame.gain * Math.sqrt(Math.max(0, error) / (WINDOW * 0.375));

    const voiced = frame.pitch > 0;
    if (voiced) {
      const height = Math.log2(frame.pitch);
      // The speaker's usual pitch, found out along the way and then removed.
      this.weight = Math.min(150, this.weight + 1);
      this.mean += (height - this.mean) / Math.max(1, this.weight);
      const melody =
        Math.max(-0.7, Math.min(0.7, height - this.mean)) * style.melody;
      this.melody += 0.35 * (melody - this.melody);
    }
    const voicing = voiced
      ? Math.min(1, Math.max(0, (frame.voicing - 0.4) / 0.4))
      : 0;
    const period = SAMPLE_RATE / (style.pitch * 2 ** this.melody);

    for (let n = 0; n < length; n++) {
      const t = 1 / (length - n);
      this.gain += (gain - this.gain) * t;
      this.voicing += (voicing - this.voicing) * t;
      this.period += (period - this.period) * t;

      let voice = 0;
      if (++this.phase >= this.period) {
        this.phase -= this.period;
        // Each push is a little different, as in a throat.
        this.pulses.push({
          at: 0,
          size: Math.sqrt(this.period) * (1 + 0.06 * this.random()),
        });
      }
      for (const pulse of this.pulses) voice += PULSE[pulse.at++] * pulse.size;
      if (this.pulses.length && this.pulses[0].at >= PULSE_LENGTH)
        this.pulses.shift();

      const white = this.random() * 1.732;
      const high = (white - this.lastNoise) * 0.7071;
      this.lastNoise = white;
      const air = style.breath + 0.12;
      const source =
        this.voicing * (voice * (1 - air * 0.5) + high * air) +
        (1 - this.voicing) * white;

      let forward = source * this.gain;
      for (let i = ORDER - 1; i >= 0; i--) {
        k[i] += (target[i] - k[i]) * t;
        forward -= k[i] * state[i];
        state[i + 1] = state[i] + k[i] * forward;
      }
      state[0] = forward;
      this.deEmphasis = forward + PRE_EMPHASIS * this.deEmphasis;
      out[start + n] = this.deEmphasis;
    }
    return start + length;
  }

  private recolour(frame: Frame): Float32Array {
    const out = new Float32Array(BINS);
    let level = 0;
    for (let bin = 0; bin < BINS; bin++) {
      out[bin] = Math.log(frame.envelope[bin] + 1e-12);
      level += out[bin] / BINS;
    }
    if (frame.gain > 0.9) {
      this.heard = Math.min(400, this.heard + 1);
      for (let bin = 0; bin < BINS; bin++)
        this.tone[bin] += (out[bin] - level - this.tone[bin]) / this.heard;
    }
    for (let bin = 0; bin < BINS; bin++)
      out[bin] = Math.exp(out[bin] - this.tone[bin] + AVERAGE_TONE[bin]);
    return out;
  }
}

export class VoiceChanger {
  private analyser = new Analyser();
  private speaker: Speaker;

  constructor(style: VoiceStyle) {
    this.speaker = new Speaker(style);
  }

  /** Takes the next piece of a recording and returns the same moment in the new voice. */
  push(input: Float32Array): Int16Array {
    const frames: Frame[] = [];
    this.analyser.push(input, frames);
    const sound = new Float32Array(frames.length * HOP * 2);
    let end = 0;
    for (const frame of frames) end = this.speaker.speak(frame, sound, end);
    const out = new Int16Array(end);
    for (let i = 0; i < out.length; i++) {
      // Bends loud peaks instead of cutting them off.
      const x = sound[i] * 1.1;
      out[i] =
        32767 *
        (Math.abs(x) < 0.6
          ? x
          : Math.sign(x) * (0.6 + 0.4 * Math.tanh((Math.abs(x) - 0.6) / 0.4)));
    }
    return out;
  }
}
