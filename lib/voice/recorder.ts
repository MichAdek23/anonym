import { requireOptionalNativeModule } from 'expo';
import { Audio } from 'expo-av';
import { File, Paths } from 'expo-file-system';
import { randomId } from '../crypto';
import { RecordingEvents, RecordingSession } from './recorder.types';
import { VoiceStyle } from './changer';

interface Events {
  [name: string]: (event: any) => void;
  onProgress: (event: { level: number; duration: number }) => void;
  onInterrupted: () => void;
}
interface VoiceRecorder {
  start(styles: VoiceStyle[]): Promise<void>;
  stop(): Promise<void>;
  save(voice: number, uri: string): Promise<void>;
  discard(): Promise<void>;
  addListener<Name extends keyof Events>(
    name: Name,
    listener: Events[Name],
  ): { remove: () => void };
}

/** Android has it (modules/voice-recorder); there is none for iPhones yet. */
const recorder = requireOptionalNativeModule<VoiceRecorder>('VoiceRecorder');

export const CAN_RECORD_VOICE = recorder !== null;

export async function startRecording(
  styles: VoiceStyle[],
  events: RecordingEvents,
): Promise<RecordingSession | null> {
  if (!recorder) return null;
  const permission = await Audio.requestPermissionsAsync();
  if (!permission.granted) return null;

  const listeners = [
    recorder.addListener('onProgress', ({ level, duration }) =>
      events.onProgress(level, duration),
    ),
    recorder.addListener('onInterrupted', events.onInterrupted),
  ];
  const saved: File[] = [];
  const quiet = () => listeners.forEach((listener) => listener.remove());
  try {
    await recorder.start(styles);
  } catch (error) {
    quiet();
    throw error;
  }
  return {
    stop: async () => {
      quiet();
      await recorder.stop();
    },
    save: async (voice) => {
      const file = new File(Paths.cache, `voice-${randomId()}.wav`);
      await recorder.save(voice, file.uri);
      saved.push(file);
      return file.uri;
    },
    discard: (sent) => {
      quiet();
      recorder.discard().catch(() => {});
      for (const file of saved)
        if (file.uri !== sent && file.exists) file.delete();
    },
  };
}
