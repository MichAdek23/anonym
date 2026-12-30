import { useEffect, useRef, useState } from 'react';
import {
  AccessibilityInfo,
  Animated,
  Easing,
  Image,
  StyleSheet,
  Text,
  View,
} from 'react-native';
import { colors } from '@/lib/theme';

/** The same size as `imageWidth` in app.json, so the system's splash turns into this one unseen. */
const LOGO = 170;
const DURATION = 2300;

/** Where the dots start: spots along the logo's lines, as fractions of its size. */
const DOTS: [number, number][] = [
  [0.527, 0.41],
  [0.246, 0.791],
  [0.867, 0.662],
  [0.129, 0.375],
  [0.363, 0.135],
  [0.557, 0.727],
  [0.773, 0.211],
  [0.311, 0.527],
  [0.768, 0.445],
  [0.428, 0.867],
  [0.141, 0.627],
  [0.574, 0.152],
  [0.352, 0.316],
  [0.68, 0.598],
  [0.387, 0.68],
  [0.217, 0.24],
  [0.639, 0.299],
  [0.885, 0.516],
  [0.445, 0.545],
  [0.164, 0.504],
  [0.574, 0.527],
  [0.656, 0.41],
  [0.803, 0.328],
  [0.791, 0.58],
  [0.24, 0.357],
  [0.469, 0.135],
  [0.533, 0.867],
  [0.533, 0.621],
  [0.334, 0.422],
  [0.211, 0.697],
  [0.861, 0.416],
  [0.334, 0.838],
  [0.428, 0.381],
  [0.779, 0.697],
  [0.645, 0.697],
  [0.299, 0.627],
  [0.463, 0.727],
  [0.65, 0.205],
  [0.287, 0.182],
  [0.686, 0.504],
  [0.568, 0.346],
  [0.193, 0.428],
  [0.451, 0.463],
  [0.709, 0.258],
  [0.164, 0.299],
  [0.457, 0.627],
  [0.281, 0.281],
  [0.117, 0.562],
  [0.867, 0.586],
  [0.117, 0.445],
  [0.791, 0.51],
  [0.838, 0.715],
  [0.762, 0.633],
  [0.773, 0.275],
  [0.773, 0.381],
  [0.545, 0.475],
  [0.176, 0.574],
  [0.41, 0.328],
  [0.416, 0.158],
  [0.58, 0.586],
  [0.369, 0.381],
  [0.299, 0.469],
  [0.48, 0.861],
  [0.51, 0.756],
  [0.158, 0.686],
  [0.182, 0.352],
  [0.855, 0.469],
  [0.68, 0.656],
  [0.41, 0.586],
  [0.328, 0.674],
  [0.299, 0.791],
  [0.832, 0.375],
];

interface SplashScreenProps {
  onFinish: () => void;
}

/** The logo glows, sends out ripples, then breaks up and drifts off like the messages do. */
export function SplashScreen({ onFinish }: SplashScreenProps) {
  const [calm, setCalm] = useState<boolean | null>(null);
  const time = useRef(new Animated.Value(0)).current;

  useEffect(() => {
    AccessibilityInfo.isReduceMotionEnabled()
      .catch(() => false)
      .then(setCalm);
  }, []);

  useEffect(() => {
    if (calm === null) return;
    const animation = Animated.timing(time, {
      toValue: 1,
      duration: calm ? 1200 : DURATION,
      easing: Easing.linear,
      useNativeDriver: true,
    });
    animation.start(({ finished }) => finished && onFinish());
    return () => animation.stop();
    // `onFinish` is new on every render of the parent; the animation runs once.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [calm]);

  const at = (
    inputRange: number[],
    outputRange: number[],
    easing = Easing.inOut(Easing.quad),
  ) =>
    time.interpolate({ inputRange, outputRange, easing, extrapolate: 'clamp' });

  const fade = at([0.88, 1], [1, 0]);

  return (
    <Animated.View
      style={[styles.screen, { opacity: fade }]}
      accessibilityLabel="Manonym"
    >
      <Animated.View
        style={[
          styles.glow,
          {
            opacity: at([0, 0.35, 0.68, 0.9], [0, 1, 1, 0]),
            transform: [{ scale: at([0, 0.45, 0.9], [0.6, 1, 1.25]) }],
          },
        ]}
      >
        <Image
          source={require('@/assets/images/splash-glow.png')}
          style={styles.fill}
        />
      </Animated.View>

      {!calm &&
        [0.1, 0.24, 0.38].map((start) => (
          <Animated.View
            key={start}
            style={[
              styles.ripple,
              {
                opacity: at([start, start + 0.06, start + 0.42], [0, 0.55, 0]),
                transform: [
                  {
                    scale: at(
                      [start, start + 0.42],
                      [0.85, 2.3],
                      Easing.out(Easing.quad),
                    ),
                  },
                ],
              },
            ]}
          />
        ))}

      <View style={styles.logo}>
        <Animated.View
          style={{
            opacity: calm ? 1 : at([0.64, 0.74], [1, 0]),
            transform: [{ scale: at([0, 0.16, 0.34], [1, 1.07, 1]) }],
          }}
        >
          <Image
            source={require('@/assets/images/splash-logo.png')}
            style={styles.logo}
          />
        </Animated.View>
        {!calm &&
          DOTS.map(([x, y], i) => {
            // Steady but uneven, so no two dots move alike.
            const wander = Math.sin(i * 12.9898) * 0.5 + 0.5;
            const start = 0.62 + x * 0.09;
            const end = start + 0.2 + wander * 0.08;
            return (
              <Animated.View
                key={i}
                style={[
                  styles.dot,
                  {
                    left: x * LOGO - 3,
                    top: y * LOGO - 3,
                    backgroundColor: y > 0.55 ? colors.primary : '#d7f7dd',
                    opacity: at([start, start + 0.03, end], [0, 1, 0]),
                    transform: [
                      {
                        translateX: at(
                          [start, end],
                          [0, (x - 0.35) * 90 + wander * 50],
                        ),
                      },
                      {
                        translateY: at([start, end], [0, -50 - wander * 120]),
                      },
                      { scale: at([start, end], [1, 0.3 + wander * 0.6]) },
                    ],
                  },
                ]}
              />
            );
          })}
      </View>

      <Animated.View
        style={[
          styles.words,
          {
            opacity: at([0.14, 0.34, 0.68, 0.8], [0, 1, 1, 0]),
            transform: [
              {
                translateY: at([0.14, 0.38], [14, 0], Easing.out(Easing.cubic)),
              },
            ],
          },
        ]}
      >
        <Text style={styles.name}>Manonym</Text>
        <Text style={styles.line}>Say it. Then it’s gone.</Text>
      </Animated.View>
    </Animated.View>
  );
}

const GLOW = 460;

const styles = StyleSheet.create({
  screen: {
    ...StyleSheet.absoluteFillObject,
    zIndex: 999,
    alignItems: 'center',
    justifyContent: 'center',
    overflow: 'hidden',
    backgroundColor: colors.bg,
  },
  fill: { width: '100%', height: '100%' },
  glow: { position: 'absolute', width: GLOW, height: GLOW },
  ripple: {
    position: 'absolute',
    width: LOGO,
    height: LOGO,
    borderRadius: LOGO / 2,
    borderWidth: 1.5,
    borderColor: colors.primary,
  },
  logo: { width: LOGO, height: LOGO },
  dot: { position: 'absolute', width: 6, height: 6, borderRadius: 3 },
  // Out of the layout, so the logo stays exactly in the middle.
  words: {
    position: 'absolute',
    top: '50%',
    marginTop: LOGO / 2 + 22,
    alignItems: 'center',
  },
  name: {
    color: colors.text,
    fontSize: 32,
    fontWeight: '800',
    letterSpacing: 0.5,
  },
  line: { color: colors.textMuted, fontSize: 16, marginTop: 6 },
});
