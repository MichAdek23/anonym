import {
  View,
  Text,
  StyleSheet,
  useWindowDimensions,
  Platform,
  Animated,
} from 'react-native';
import { useState, useEffect, useRef, useCallback } from 'react';
import {
  UserX,
  Clock,
  EyeOff,
  Lock,
  Zap,
  Smartphone,
} from 'lucide-react-native';
import { AnimatedSpiral } from './AnimatedSpiral';

const FEATURES = [
  {
    icon: UserX,
    title: 'Zero Identity',
    description:
      'No email, phone, or sign-up needed. Start chatting instantly with complete anonymity.',
  },
  {
    icon: Clock,
    title: 'Self-Destructing',
    description:
      'Set your timer. Messages vanish automatically, leaving no digital trace behind.',
  },
  {
    icon: EyeOff,
    title: 'Screenshot Blocking',
    description:
      'Built-in screen capture protection prevents others from saving your conversations.',
  },
  {
    icon: Lock,
    title: 'End-to-End Private',
    description:
      'Your messages stay between you and your chat partners. We never see your content.',
  },
  {
    icon: Zap,
    title: 'Real-Time Sync',
    description:
      'Instant message delivery with live updates. Fast, reliable, and always connected.',
  },
  {
    icon: Smartphone,
    title: 'Cross-Platform',
    description:
      'Works on Android and in any browser. Same privacy experience on every device.',
  },
];

function useInView(threshold = 0.15, settleMs = 800) {
  const ref = useRef<View>(null);
  const [visible, setVisible] = useState(Platform.OS !== 'web');
  const [settled, setSettled] = useState(Platform.OS !== 'web');

  useEffect(() => {
    if (Platform.OS !== 'web' || !ref.current) return;
    const observer = new IntersectionObserver(
      ([entry]) => {
        if (entry.isIntersecting) {
          setVisible(true);
        } else {
          setVisible(false);
          setSettled(false);
        }
      },
      { threshold },
    );
    observer.observe(ref.current as unknown as Element);
    return () => observer.disconnect();
  }, [threshold]);

  useEffect(() => {
    if (!visible) return;
    const t = setTimeout(() => setSettled(true), settleMs);
    return () => clearTimeout(t);
  }, [visible, settleMs]);

  return { ref, visible, settled };
}

export function FeaturesSection() {
  const { width } = useWindowDimensions();
  const isDesktop = width >= 1024;
  const isTablet = width >= 640;
  const cardWidth = isDesktop ? '30%' : isTablet ? '46%' : '100%';
  const { ref, visible, settled } = useInView();
  const [hoveredIndex, setHoveredIndex] = useState<number | null>(null);

  const glowX = useRef(new Animated.Value(0)).current;
  const glowY = useRef(new Animated.Value(0)).current;
  const glowOpacity = useRef(new Animated.Value(0)).current;
  const sectionRef = useRef<View>(null);

  useEffect(() => {
    if (Platform.OS !== 'web') return;

    const GLOW_RADIUS = 250;

    const handleMouseMove = (e: MouseEvent) => {
      const el = sectionRef.current as unknown as HTMLElement;
      if (!el) return;
      const rect = el.getBoundingClientRect();
      const inside =
        e.clientY >= rect.top &&
        e.clientY <= rect.bottom &&
        e.clientX >= rect.left &&
        e.clientX <= rect.right;

      if (!inside) {
        Animated.timing(glowOpacity, {
          toValue: 0,
          duration: 300,
          useNativeDriver: true,
        }).start();
        return;
      }

      const localX = e.clientX - rect.left - GLOW_RADIUS;
      const localY = e.clientY - rect.top - GLOW_RADIUS;

      Animated.spring(glowX, {
        toValue: localX,
        useNativeDriver: true,
        tension: 50,
        friction: 12,
      }).start();

      Animated.spring(glowY, {
        toValue: localY,
        useNativeDriver: true,
        tension: 50,
        friction: 12,
      }).start();

      Animated.timing(glowOpacity, {
        toValue: 1,
        duration: 200,
        useNativeDriver: true,
      }).start();
    };

    window.addEventListener('mousemove', handleMouseMove);
    return () => window.removeEventListener('mousemove', handleMouseMove);
  }, []);

  const handleMouseEnter = useCallback((index: number) => {
    setHoveredIndex(index);
  }, []);

  const handleMouseLeave = useCallback(() => {
    setHoveredIndex(null);
  }, []);

  return (
    <View
      ref={sectionRef}
      style={[styles.container, isDesktop && styles.containerDesktop]}
    >
      <AnimatedSpiral
        size={600}
        opacity={0.25}
        strokeWidth={1.5}
        top="5%"
        left="0%"
        duration={45}
        direction="counterclockwise"
        turns={7}
      />
      <AnimatedSpiral
        size={400}
        opacity={0.28}
        strokeWidth={1.2}
        bottom="8%"
        right="2%"
        duration={35}
        direction="clockwise"
        turns={5}
      />

      <Animated.View
        style={[
          styles.sectionGlow,
          {
            opacity: glowOpacity,
            transform: [{ translateX: glowX }, { translateY: glowY }],
          },
        ]}
      />

      <View ref={ref} style={[styles.inner, { maxWidth: 1200 }]}>
        <Text
          style={[
            styles.sectionTitle,
            isDesktop && styles.sectionTitleDesktop,
            {
              opacity: visible ? 1 : 0,
              transform: [{ translateY: visible ? 0 : 30 }],
            },
            Platform.OS === 'web' &&
              ({
                transition: 'opacity 0.6s ease-out, transform 0.6s ease-out',
              } as any),
          ]}
        >
          Built for Privacy
        </Text>
        <Text
          style={[
            styles.sectionSubtitle,
            {
              opacity: visible ? 1 : 0,
              transform: [{ translateY: visible ? 0 : 30 }],
            },
            Platform.OS === 'web' &&
              ({
                transition:
                  'opacity 0.6s ease-out 0.1s, transform 0.6s ease-out 0.1s',
              } as any),
          ]}
        >
          Every feature designed to keep your conversations truly private
        </Text>

        <View style={styles.grid}>
          {FEATURES.map((feature, index) => {
            const IconComponent = feature.icon;
            const isHovered = hoveredIndex === index;
            const delay = 0.15 + index * 0.08;
            const entranceTransition = `opacity 0.5s ease-out ${delay}s, transform 0.5s ease-out ${delay}s, border-color 0.3s ease, background-color 0.3s ease`;
            const hoverTransition =
              'transform 0.3s ease-out, border-color 0.3s ease, background-color 0.3s ease';
            return (
              <View
                key={index}
                // @ts-ignore
                onMouseEnter={() => handleMouseEnter(index)}
                // @ts-ignore
                onMouseLeave={handleMouseLeave}
                style={[
                  styles.card,
                  { width: cardWidth as any },
                  {
                    opacity: visible ? 1 : 0,
                    transform: [
                      { translateY: visible ? (isHovered ? -6 : 0) : 30 },
                      { scale: isHovered ? 1.02 : 1 },
                    ],
                    borderColor: isHovered
                      ? 'rgba(76, 175, 80, 0.3)'
                      : '#1a1a1a',
                    backgroundColor: isHovered ? '#151515' : '#111',
                  },
                  Platform.OS === 'web' &&
                    ({
                      transition: settled
                        ? hoverTransition
                        : entranceTransition,
                      cursor: 'default',
                    } as any),
                ]}
              >
                <View
                  style={[
                    styles.iconContainer,
                    isHovered && styles.iconContainerHovered,
                    Platform.OS === 'web' &&
                      ({
                        transition: 'background-color 0.3s ease',
                      } as any),
                  ]}
                >
                  <IconComponent size={24} color="#4CAF50" />
                </View>
                <Text style={styles.cardTitle}>{feature.title}</Text>
                <Text style={styles.cardDescription}>
                  {feature.description}
                </Text>
              </View>
            );
          })}
        </View>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    backgroundColor: '#060606',
    paddingVertical: 80,
    paddingHorizontal: 24,
    position: 'relative',
    overflow: 'hidden',
    justifyContent: 'center',
  },
  containerDesktop: {
    minHeight: '100vh' as any,
  },
  sectionGlow: {
    position: 'absolute',
    top: 0,
    left: 0,
    width: 500,
    height: 500,
    borderRadius: 250,
    backgroundColor: 'rgba(76, 175, 80, 0.045)',
  },
  inner: {
    alignSelf: 'center',
    width: '100%',
  },
  sectionTitle: {
    fontSize: 32,
    fontWeight: '700',
    color: '#fff',
    textAlign: 'center',
    marginBottom: 12,
  },
  sectionTitleDesktop: {
    fontSize: 40,
  },
  sectionSubtitle: {
    fontSize: 16,
    color: '#888',
    textAlign: 'center',
    marginBottom: 48,
    lineHeight: 24,
  },
  grid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    justifyContent: 'center',
    gap: 20,
  },
  card: {
    borderWidth: 1,
    borderRadius: 16,
    padding: 28,
  },
  iconContainer: {
    width: 48,
    height: 48,
    borderRadius: 12,
    backgroundColor: 'rgba(76, 175, 80, 0.08)',
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: 16,
  },
  iconContainerHovered: {
    backgroundColor: 'rgba(76, 175, 80, 0.15)',
  },
  cardTitle: {
    fontSize: 18,
    fontWeight: '600',
    color: '#fff',
    marginBottom: 8,
  },
  cardDescription: {
    fontSize: 14,
    color: '#777',
    lineHeight: 22,
  },
});
