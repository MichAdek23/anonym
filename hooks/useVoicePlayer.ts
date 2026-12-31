import { useCallback, useEffect, useRef, useState } from 'react';
import { Audio, AVPlaybackStatus } from 'expo-av';

/** Pauses whichever note is playing, so that two never talk at once. */
let pauseCurrent: (() => void) | null = null;

export function useVoicePlayer(uri: string | null) {
  const sound = useRef<Audio.Sound | null>(null);
  const [playing, setPlaying] = useState(false);
  /** How far it has got, from 0 to 1. */
  const [progress, setProgress] = useState(0);
  const [failed, setFailed] = useState(false);

  const pause = useCallback(() => {
    sound.current?.pauseAsync().catch(() => {});
    setPlaying(false);
  }, []);

  useEffect(() => {
    setPlaying(false);
    setProgress(0);
    setFailed(false);
    return () => {
      if (pauseCurrent === pause) pauseCurrent = null;
      sound.current?.unloadAsync().catch(() => {});
      sound.current = null;
    };
  }, [uri, pause]);

  const onStatus = useCallback((status: AVPlaybackStatus) => {
    if (!status.isLoaded) return;
    if (status.didJustFinish) {
      setPlaying(false);
      setProgress(0);
    } else if (status.isPlaying && status.durationMillis) {
      setProgress(status.positionMillis / status.durationMillis);
    }
  }, []);

  const toggle = useCallback(async () => {
    if (!uri) return;
    if (playing) return pause();
    if (pauseCurrent !== pause) pauseCurrent?.();
    pauseCurrent = pause;
    setPlaying(true);
    try {
      if (!sound.current) {
        await Audio.setAudioModeAsync({ playsInSilentModeIOS: true });
        const loaded = await Audio.Sound.createAsync(
          { uri },
          { progressUpdateIntervalMillis: 80 },
          onStatus,
        );
        sound.current = loaded.sound;
      }
      const status = await sound.current.getStatusAsync();
      const finished =
        status.isLoaded &&
        !!status.durationMillis &&
        status.positionMillis >= status.durationMillis - 30;
      if (finished) await sound.current.replayAsync();
      else await sound.current.playAsync();
    } catch (error) {
      console.warn('Could not play voice note:', error);
      setPlaying(false);
      setFailed(true);
    }
  }, [uri, playing, pause, onStatus]);

  return { playing, progress, failed, toggle };
}
