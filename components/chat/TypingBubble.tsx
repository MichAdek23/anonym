import { useEffect, useRef } from 'react';
import { Animated, Easing, StyleSheet, View } from 'react-native';
import { colors } from '@/lib/theme';

const DOTS = [0, 1, 2];

/** Three dots that take turns to rise, in a bubble like the other person's messages. */
export function TypingBubble() {
  const time = useRef(new Animated.Value(0)).current;

  useEffect(() => {
    const loop = Animated.loop(
      Animated.timing(time, {
        toValue: 1,
        duration: 1200,
        easing: Easing.linear,
        useNativeDriver: true,
      }),
    );
    loop.start();
    return () => loop.stop();
  }, [time]);

  return (
    <View
      style={styles.row}
      accessible
      accessibilityLabel="Typing"
      accessibilityLiveRegion="polite"
    >
      <View style={styles.bubble}>
        {DOTS.map((i) => {
          const inputRange = [0, 0.15, 0.3, 1].map((t, k) =>
            k === 3 ? 1 : t + i * 0.15 + (k === 0 ? 0.0001 : 0),
          );
          return (
            <Animated.View
              key={i}
              style={[
                styles.dot,
                {
                  opacity: time.interpolate({
                    inputRange,
                    outputRange: [0.4, 1, 0.4, 0.4],
                    extrapolate: 'clamp',
                  }),
                  transform: [
                    {
                      translateY: time.interpolate({
                        inputRange,
                        outputRange: [0, -4, 0, 0],
                        extrapolate: 'clamp',
                      }),
                    },
                  ],
                },
              ]}
            />
          );
        })}
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  row: { paddingHorizontal: 12, paddingBottom: 9 },
  bubble: {
    flexDirection: 'row',
    alignSelf: 'flex-start',
    alignItems: 'center',
    gap: 5,
    height: 38,
    paddingHorizontal: 15,
    borderRadius: 18,
    borderBottomLeftRadius: 5,
    backgroundColor: colors.surfaceRaised,
  },
  dot: {
    width: 7,
    height: 7,
    borderRadius: 4,
    backgroundColor: colors.textMuted,
  },
});
