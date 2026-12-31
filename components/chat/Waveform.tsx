import { StyleSheet, View } from 'react-native';

interface WaveformProps {
  /** Digits from 0 to 9, one for each bar. */
  peaks: string;
  /** From 0 to 1: how much of it has been played. */
  progress: number;
  color: string;
  playedColor: string;
}

export function Waveform({
  peaks,
  progress,
  color,
  playedColor,
}: WaveformProps) {
  return (
    <View style={styles.row} accessible={false}>
      {[...peaks].map((peak, i) => (
        <View
          key={i}
          style={[
            styles.bar,
            {
              height: 3 + Number(peak) * 2.4,
              backgroundColor:
                (i + 0.5) / peaks.length <= progress ? playedColor : color,
            },
          ]}
        />
      ))}
    </View>
  );
}

const styles = StyleSheet.create({
  row: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 2,
    height: 28,
    overflow: 'hidden',
  },
  bar: { flex: 1, maxWidth: 4, borderRadius: 2 },
});
