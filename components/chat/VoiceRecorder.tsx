import { useCallback, useEffect, useRef, useState } from 'react';
import {
  ActivityIndicator,
  Pressable,
  StyleSheet,
  Text,
  View,
} from 'react-native';
import {
  Check,
  Pause,
  Play,
  SendHorizontal,
  Trash2,
} from 'lucide-react-native';
import { useVoicePlayer } from '@/hooks/useVoicePlayer';
import { formatDuration } from '@/lib/dateUtils';
import { tapFeedback } from '@/lib/haptics';
import { readVoiceFile, VoiceDraft } from '@/lib/media';
import { colors } from '@/lib/theme';
import { startRecording } from '@/lib/voice/recorder';
import { RecordingEvents, RecordingSession } from '@/lib/voice/recorder.types';
import { newStyles, VOICES } from '@/lib/voice/voices';
import { Waveform } from './Waveform';

const MAX_MS = 120_000;
const MIN_MS = 700;
const LIVE_BARS = 32;

interface VoiceRecorderProps {
  onSend: (note: VoiceDraft) => void;
  /** `problem` is set when nothing could be recorded. */
  onClose: (problem?: string) => void;
}

/** Takes the place of the text box: first records, then lets the person listen and choose. */
export function VoiceRecorder({ onSend, onClose }: VoiceRecorderProps) {
  const session = useRef<RecordingSession | null>(null);
  const sent = useRef<string | undefined>(undefined);
  const [phase, setPhase] = useState<'starting' | 'recording' | 'review'>(
    'starting',
  );
  const [elapsed, setElapsed] = useState(0);
  const [levels, setLevels] = useState('0'.repeat(LIVE_BARS));
  const [voice, setVoice] = useState(0);
  const [notes, setNotes] = useState<Record<number, VoiceDraft>>({});
  const note = notes[voice];
  const player = useVoicePlayer(note?.uri ?? null);

  const stop = useCallback(async () => {
    if (!session.current) return;
    tapFeedback();
    setPhase('review');
    await session.current.stop();
  }, []);

  useEffect(() => {
    let current = true;
    // Inside the promise, so that whatever goes wrong ends in a message, not in a crash.
    const begin = async (events: RecordingEvents) =>
      startRecording(newStyles(), events);
    begin({
      onProgress: (level, duration) => {
        if (!current) return;
        setElapsed(duration);
        const bar = Math.min(9, Math.round(Math.sqrt(level) * 10));
        setLevels((all) => all.slice(1) + bar);
        if (duration >= MAX_MS) stop();
      },
      onInterrupted: () => current && setPhase('review'),
    })
      .then((started) => {
        if (!started) {
          if (current) onClose('Allow the microphone to send voice notes.');
        } else if (!current) {
          started.discard();
        } else {
          session.current = started;
          setPhase((now) => (now === 'starting' ? 'recording' : now));
        }
      })
      .catch((error) => {
        console.warn('Could not record:', error?.message);
        if (current) onClose('Couldn’t use the microphone. Try again.');
      });
    return () => {
      current = false;
      session.current?.discard(sent.current);
    };
    // Records once, from when it appears.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  // Each voice is only written to a file when it is asked for.
  useEffect(() => {
    if (phase !== 'review' || notes[voice]) return;
    let current = true;
    (async () => {
      try {
        await session.current!.stop();
        const uri = await session.current!.save(voice);
        const draft = await readVoiceFile(uri);
        if (!current) return;
        if (draft.duration < MIN_MS) onClose('That was too short.');
        else setNotes((all) => ({ ...all, [voice]: draft }));
      } catch (error) {
        console.warn('Could not finish the voice note:', error);
        if (current) onClose('Couldn’t finish the voice note. Try again.');
      }
    })();
    return () => {
      current = false;
    };
  }, [phase, voice, notes, onClose]);

  const send = () => {
    if (!note) return;
    sent.current = note.uri;
    onSend(note);
    onClose();
  };

  const Icon = player.playing ? Pause : Play;
  const review = phase === 'review';

  return (
    <View style={styles.container}>
      {review ? (
        <>
          <View
            style={styles.voices}
            accessibilityRole="radiogroup"
            accessibilityLabel="Voice"
          >
            {VOICES.map((name, i) => (
              <Pressable
                key={name}
                style={[styles.voice, voice === i && styles.voiceOn]}
                onPress={() => setVoice(i)}
                accessibilityRole="radio"
                accessibilityState={{ checked: voice === i }}
              >
                <Text style={[styles.voiceText, voice === i && styles.textOn]}>
                  {name}
                </Text>
              </Pressable>
            ))}
          </View>
          <Text style={styles.hint}>
            Your real voice was not kept. People may still know you by your
            accent or your words.
          </Text>
        </>
      ) : (
        <Text style={styles.hint}>Your voice is changed while you speak.</Text>
      )}
      <View style={styles.row}>
        <Pressable
          style={styles.plain}
          onPress={() => onClose()}
          accessibilityRole="button"
          accessibilityLabel="Delete recording"
        >
          <Trash2 size={22} color={colors.danger} />
        </Pressable>

        <View style={styles.bar}>
          {!review ? (
            <View
              style={[styles.dot, phase === 'recording' && styles.dotOn]}
              accessible={false}
            />
          ) : note ? (
            <Pressable
              onPress={player.toggle}
              hitSlop={12}
              accessibilityRole="button"
              accessibilityLabel={player.playing ? 'Pause' : 'Listen first'}
            >
              <Icon size={20} color={colors.primary} fill={colors.primary} />
            </Pressable>
          ) : (
            <ActivityIndicator size="small" color={colors.primary} />
          )}
          <Waveform
            peaks={review ? (note?.peaks ?? '') : levels}
            progress={review ? player.progress : 1}
            color={colors.textFaint}
            playedColor={colors.primary}
          />
          <Text style={styles.time}>
            {formatDuration(review ? (note?.duration ?? elapsed) : elapsed)}
          </Text>
        </View>

        <Pressable
          style={[
            styles.round,
            (review ? !note : phase !== 'recording') && styles.off,
          ]}
          onPress={review ? send : stop}
          disabled={review ? !note : phase !== 'recording'}
          accessibilityRole="button"
          accessibilityLabel={review ? 'Send voice note' : 'Finish recording'}
        >
          {review ? (
            <SendHorizontal size={21} color={colors.onPrimary} />
          ) : (
            <Check size={23} color={colors.onPrimary} strokeWidth={3} />
          )}
        </Pressable>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  container: { paddingHorizontal: 8, paddingTop: 10, gap: 8 },
  voices: { flexDirection: 'row', justifyContent: 'center', gap: 8 },
  voice: {
    height: 40,
    paddingHorizontal: 18,
    justifyContent: 'center',
    borderRadius: 20,
    borderWidth: 1.5,
    borderColor: colors.border,
  },
  voiceOn: {
    borderColor: colors.primary,
    backgroundColor: colors.primarySoft,
  },
  voiceText: { color: colors.textMuted, fontSize: 14, fontWeight: '600' },
  textOn: { color: colors.text },
  hint: {
    color: colors.textMuted,
    fontSize: 13,
    lineHeight: 18,
    textAlign: 'center',
    paddingHorizontal: 16,
  },
  row: { flexDirection: 'row', alignItems: 'center', gap: 6 },
  plain: {
    width: 44,
    height: 44,
    alignItems: 'center',
    justifyContent: 'center',
  },
  bar: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
    height: 46,
    paddingHorizontal: 16,
    borderRadius: 23,
    backgroundColor: colors.surfaceRaised,
  },
  dot: {
    width: 11,
    height: 11,
    borderRadius: 6,
    backgroundColor: colors.textFaint,
  },
  dotOn: { backgroundColor: colors.danger },
  time: {
    color: colors.text,
    fontSize: 14,
    minWidth: 32,
    textAlign: 'right',
    fontVariant: ['tabular-nums'],
  },
  round: {
    width: 44,
    height: 44,
    borderRadius: 22,
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: colors.primary,
  },
  off: { opacity: 0.4 },
});
