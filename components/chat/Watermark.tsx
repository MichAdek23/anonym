import { Image, StyleSheet, Text, View } from 'react-native';

const EVERY = 420;

/**
 * Marks laid over an exported picture, alternating sides on the way down, so one is left
 * in the frame however the picture is cropped.
 */
export function Watermark({ height }: { height: number }) {
  const count = Math.max(1, Math.round(height / EVERY));
  return (
    <View style={StyleSheet.absoluteFill} pointerEvents="none">
      {Array.from({ length: count }, (_, i) => (
        <View
          key={i}
          style={[
            styles.mark,
            i % 2 ? styles.left : styles.right,
            { top: ((i + 0.5) * height) / count - 22 },
          ]}
        >
          <Image source={require('@/assets/m.png')} style={styles.logo} />
          <View>
            <Text style={styles.name}>Manonym</Text>
            <Text style={styles.site}>manonym.buzz</Text>
          </View>
        </View>
      ))}
    </View>
  );
}

const shadow = {
  textShadowColor: 'rgba(0, 0, 0, 0.75)',
  textShadowOffset: { width: 0, height: 1 },
  textShadowRadius: 3,
};

const styles = StyleSheet.create({
  mark: {
    position: 'absolute',
    flexDirection: 'row',
    alignItems: 'center',
    gap: 7,
    opacity: 0.62,
  },
  left: { left: 14 },
  right: { right: 14 },
  logo: { width: 30, height: 30 },
  name: {
    color: '#fff',
    fontSize: 17,
    lineHeight: 20,
    fontWeight: '800',
    ...shadow,
  },
  site: {
    color: '#fff',
    fontSize: 11,
    lineHeight: 14,
    fontWeight: '600',
    ...shadow,
  },
});
