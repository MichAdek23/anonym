import { useEffect, useState } from 'react';
import {
  ActivityIndicator,
  Pressable,
  StyleSheet,
  Text,
  View,
} from 'react-native';
import { Pause, Play, RotateCw } from 'lucide-react-native';
import { useMedia } from '@/hooks/useMedia';
import { useVoicePlayer } from '@/hooks/useVoicePlayer';
import { formatDuration } from '@/lib/dateUtils';
import { colors } from '@/lib/theme';
import { Media } from '@/types/chat';
import { Waveform } from './Waveform';

interface VoiceNoteProps {
  media: Media;
  isOwn: boolean;
  onLongPress?: () => void;
  onLoaded?: () => void;
}

export function VoiceNote({
  media,
  isOwn,
  onLongPress,
  onLoaded,
}: VoiceNoteProps) {
  // Fetched when someone wants to hear it, not while scrolling past.
  const [wanted, setWanted] = useState(false);
  const { uri, failed, retry } = useMedia(media, wanted);
  const player = useVoicePlayer(uri);
  const { toggle } = player;

  useEffect(() => {
    onLoaded?.();
    // Only for exported pictures, which wait for everything in them once.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  // The first tap also plays, as soon as the note is here.
  const [playNext, setPlayNext] = useState(false);
  useEffect(() => {
    if (!uri || !playNext) return;
    setPlayNext(false);
    toggle();
  }, [uri, playNext, toggle]);

  const press = () => {
    if (failed) retry();
    if (uri) return toggle();
    setWanted(true);
    setPlayNext(true);
  };

  const broken = failed || player.failed;
  const waiting = playNext && !broken;
  const duration = media.duration ?? 0;
  const shown = player.progress > 0 ? player.progress * duration : duration;
  const Icon = broken ? RotateCw : player.playing ? Pause : Play;

  return (
    <View style={styles.row}>
      <Pressable
        style={styles.button}
        onPress={press}
        onLongPress={onLongPress}
        delayLongPress={300}
        hitSlop={6}
        accessibilityRole="button"
        accessibilityLabel={
          broken
            ? 'Couldn’t load the voice note. Try again'
            : player.playing
              ? 'Pause voice note'
              : `Play voice note, ${Math.max(1, Math.round(duration / 1000))} seconds`
        }
      >
        {waiting ? (
          <ActivityIndicator size="small" color={colors.onPrimary} />
        ) : (
          <Icon size={19} color={colors.onPrimary} fill={colors.onPrimary} />
        )}
      </Pressable>
      <Waveform
        peaks={media.peaks ?? ''}
        progress={player.progress}
        color={isOwn ? 'rgba(255, 255, 255, 0.38)' : colors.textFaint}
        playedColor={isOwn ? '#fff' : colors.primary}
      />
      <Text style={styles.time}>{formatDuration(shown)}</Text>
    </View>
  );
}

const styles = StyleSheet.create({
  row: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
    width: 236,
    maxWidth: '100%',
    paddingVertical: 4,
    paddingHorizontal: 6,
  },
  button: {
    width: 40,
    height: 40,
    borderRadius: 20,
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: colors.primary,
  },
  time: {
    color: colors.text,
    fontSize: 13,
    minWidth: 30,
    fontVariant: ['tabular-nums'],
  },
});
