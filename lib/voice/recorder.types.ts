export interface RecordingSession {
  /** Ends the recording. After this the voices can be saved. */
  stop: () => Promise<void>;
  /** The recording in one of the voices, as a WAV file. */
  save: (voice: number) => Promise<string>;
  /** Forgets everything that was recorded, except for the file that was sent. */
  discard: (sent?: string) => void;
}

export interface RecordingEvents {
  /** `level` goes from 0 to 1, `duration` is in milliseconds. */
  onProgress: (level: number, duration: number) => void;
  /** The system ended the recording, for example because the app was left. */
  onInterrupted: () => void;
}
