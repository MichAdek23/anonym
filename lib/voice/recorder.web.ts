import { SAMPLE_RATE, VoiceChanger, VoiceStyle } from './changer';
import { toWav } from './codec';
import { RecordingEvents, RecordingSession } from './recorder.types';

export const CAN_RECORD_VOICE =
  typeof window !== 'undefined' &&
  !!navigator.mediaDevices?.getUserMedia &&
  'AudioWorkletNode' in window;

/** Passes the microphone's sound on in pieces of about a twentieth of a second. */
const LISTENER = `registerProcessor('listener', class extends AudioWorkletProcessor {
  constructor() { super(); this.piece = new Float32Array(2048); this.at = 0; }
  process([input]) {
    const sound = input[0];
    if (sound) for (let i = 0; i < sound.length; i++) {
      this.piece[this.at++] = sound[i];
      if (this.at === this.piece.length) { this.port.postMessage(this.piece); this.at = 0; }
    }
    return true;
  }
});`;

/** Microphones run at their own rate, mostly 48 kHz. Filters as well, or "s" turns to noise. */
class Resampler {
  private static HALF = 16;
  private past = new Float32Array(0);
  private at = Resampler.HALF;
  private step: number;

  constructor(rate: number) {
    this.step = rate / SAMPLE_RATE;
  }

  push(input: Float32Array): Float32Array {
    const { HALF } = Resampler;
    const sound = new Float32Array(this.past.length + input.length);
    sound.set(this.past);
    sound.set(input, this.past.length);
    const cutoff = Math.min(1, 0.92 / this.step);
    const out: number[] = [];
    while (this.at + HALF < sound.length) {
      const middle = Math.floor(this.at);
      let sum = 0;
      let weight = 0;
      for (let i = middle - HALF + 1; i <= middle + HALF; i++) {
        const x = i - this.at;
        const angle = Math.PI * x * cutoff;
        const w =
          (Math.abs(x) < 1e-6 ? 1 : Math.sin(angle) / angle) *
          (0.5 + 0.5 * Math.cos((Math.PI * x) / (HALF + 1)));
        sum += (sound[i] ?? 0) * w;
        weight += w;
      }
      out.push(sum / weight);
      this.at += this.step;
    }
    const drop = Math.max(0, Math.floor(this.at) - HALF);
    this.past = sound.slice(drop);
    this.at -= drop;
    return Float32Array.from(out);
  }
}

export async function startRecording(
  styles: VoiceStyle[],
  events: RecordingEvents,
): Promise<RecordingSession | null> {
  let stream: MediaStream;
  try {
    stream = await navigator.mediaDevices.getUserMedia({
      audio: {
        channelCount: 1,
        noiseSuppression: true,
        echoCancellation: false,
      },
    });
  } catch (error) {
    if ((error as Error).name === 'NotAllowedError') return null;
    throw error;
  }

  const context = new AudioContext();
  const code = URL.createObjectURL(
    new Blob([LISTENER], { type: 'text/javascript' }),
  );
  const release = () => {
    stream.getTracks().forEach((track) => track.stop());
    if (context.state !== 'closed') context.close().catch(() => {});
  };
  try {
    await context.audioWorklet.addModule(code);
  } catch (error) {
    release();
    throw error;
  } finally {
    URL.revokeObjectURL(code);
  }

  const resampler = new Resampler(context.sampleRate);
  let voices = styles.map((style) => ({
    changer: new VoiceChanger(style),
    pieces: [] as Int16Array[],
  }));
  const saved: string[] = [];
  let heard = 0;

  const node = new AudioWorkletNode(context, 'listener', {
    numberOfOutputs: 0,
  });
  node.port.onmessage = ({ data }: MessageEvent<Float32Array>) => {
    const sound = resampler.push(data);
    let level = 0;
    for (const x of sound) level = Math.max(level, Math.abs(x));
    heard += sound.length;
    for (const { changer, pieces } of voices) pieces.push(changer.push(sound));
    events.onProgress(level, (heard * 1000) / SAMPLE_RATE);
  };
  context.createMediaStreamSource(stream).connect(node);
  stream.getAudioTracks()[0].onended = events.onInterrupted;
  await context.resume();

  const stop = async () => {
    node.port.onmessage = null;
    release();
  };
  return {
    stop,
    save: async (voice) => {
      const { pieces } = voices[voice];
      const samples = new Int16Array(
        pieces.reduce((sum, piece) => sum + piece.length, 0),
      );
      let at = 0;
      for (const piece of pieces) {
        samples.set(piece, at);
        at += piece.length;
      }
      const uri = URL.createObjectURL(
        new Blob([toWav(samples) as BlobPart], { type: 'audio/wav' }),
      );
      saved.push(uri);
      return uri;
    },
    discard: (sent) => {
      stop();
      voices = [];
      for (const uri of saved) if (uri !== sent) URL.revokeObjectURL(uri);
    },
  };
}
