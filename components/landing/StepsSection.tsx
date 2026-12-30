import {
  View,
  Text,
  TouchableOpacity,
  StyleSheet,
  useWindowDimensions,
  Platform,
  Animated,
} from 'react-native';
import { useState, useEffect, useRef, useCallback } from 'react';
import { useRouter } from 'expo-router';
import { ArrowRight } from 'lucide-react-native';
import { LinearGradient } from 'expo-linear-gradient';
import { AnimatedSpiral } from './AnimatedSpiral';

const STEPS = [
  {
    number: '01',
    title: 'Create a Room',
    description:
      'Set up an anonymous chat room in seconds. Choose how long your messages last.',
  },
  {
    number: '02',
    title: 'Share the Code',
    description:
      'Send the room code or invite link to anyone you want to invite.',
  },
  {
    number: '03',
    title: 'Chat Freely',
    description:
      'Talk without identity or tracking. Messages expire automatically.',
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

interface StepsSectionProps {
  onDownloadPress: () => void;
}

export function StepsSection({ onDownloadPress }: StepsSectionProps) {
  const router = useRouter();
  const { width } = useWindowDimensions();
  const isDesktop = width >= 1024;
  const isTablet = width >= 640;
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
        size={550}
        opacity={0.25}
        strokeWidth={1.5}
        top="3%"
        right="0%"
        duration={50}
        direction="clockwise"
        turns={6}
      />
      <AnimatedSpiral
        size={380}
        opacity={0.3}
        strokeWidth={1.2}
        bottom="10%"
        left="2%"
        duration={38}
        direction="counterclockwise"
        turns={4}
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
          How It Works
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
          Start a private conversation in three simple steps
        </Text>

        <View style={[styles.stepsRow, !isTablet && styles.stepsRowMobile]}>
          {STEPS.map((step, index) => {
            const isHovered = hoveredIndex === index;
            const delay = 0.15 + index * 0.12;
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
                  styles.stepCard,
                  isTablet && styles.stepCardFlex,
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
                <Text
                  style={[
                    styles.stepNumber,
                    isHovered && { color: '#66BB6A' },
                    Platform.OS === 'web' &&
                      ({
                        transition: 'color 0.3s ease',
                      } as any),
                  ]}
                >
                  {step.number}
                </Text>
                <Text style={styles.stepTitle}>{step.title}</Text>
                <Text style={styles.stepDescription}>{step.description}</Text>
              </View>
            );
          })}
        </View>

        <View
          style={[
            {
              opacity: visible ? 1 : 0,
              transform: [{ translateY: visible ? 0 : 30 }],
            },
            Platform.OS === 'web' &&
              ({
                transition: settled
                  ? 'none'
                  : 'opacity 0.6s ease-out 0.6s, transform 0.6s ease-out 0.6s',
              } as any),
          ]}
        >
          <LinearGradient
            colors={['#152415', '#0f1c0f']}
            style={styles.ctaBanner}
            start={{ x: 0, y: 0 }}
            end={{ x: 1, y: 1 }}
          >
            <View style={styles.ctaBannerContent}>
              <Text
                style={[styles.ctaTitle, isDesktop && styles.ctaTitleDesktop]}
              >
                Ready to chat without a trace?
              </Text>
              <Text style={styles.ctaSubtitle}>
                Download Manonym and start your first anonymous conversation in
                under 30 seconds.
              </Text>
              <View
                style={[
                  styles.ctaButtons,
                  !isTablet && styles.ctaButtonsMobile,
                ]}
              >
                <TouchableOpacity
                  style={styles.ctaPrimary}
                  onPress={onDownloadPress}
                  activeOpacity={0.8}
                >
                  <Text style={styles.ctaPrimaryText}>
                    Get it on Google Play
                  </Text>
                  <ArrowRight size={18} color="#fff" />
                </TouchableOpacity>
                <TouchableOpacity
                  style={styles.ctaSecondary}
                  onPress={() => router.push('/open')}
                  activeOpacity={0.8}
                >
                  <Text style={styles.ctaSecondaryText}>Use in browser</Text>
                </TouchableOpacity>
              </View>
            </View>
          </LinearGradient>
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
  stepsRow: {
    flexDirection: 'row',
    gap: 20,
    marginBottom: 64,
  },
  stepsRowMobile: {
    flexDirection: 'column',
  },
  stepCard: {
    borderWidth: 1,
    borderRadius: 16,
    padding: 28,
  },
  stepCardFlex: {
    flex: 1,
  },
  stepNumber: {
    fontSize: 40,
    fontWeight: '800',
    color: '#4CAF50',
    marginBottom: 12,
    letterSpacing: -1,
  },
  stepTitle: {
    fontSize: 20,
    fontWeight: '600',
    color: '#fff',
    marginBottom: 8,
  },
  stepDescription: {
    fontSize: 14,
    color: '#777',
    lineHeight: 22,
  },
  ctaBanner: {
    borderRadius: 20,
    borderWidth: 1,
    borderColor: 'rgba(76, 175, 80, 0.15)',
    overflow: 'hidden',
  },
  ctaBannerContent: {
    padding: 48,
    alignItems: 'center',
  },
  ctaTitle: {
    fontSize: 28,
    fontWeight: '700',
    color: '#fff',
    textAlign: 'center',
    marginBottom: 12,
  },
  ctaTitleDesktop: {
    fontSize: 36,
  },
  ctaSubtitle: {
    fontSize: 16,
    color: '#999',
    textAlign: 'center',
    marginBottom: 32,
    maxWidth: 500,
    lineHeight: 24,
  },
  ctaButtons: {
    flexDirection: 'row',
    gap: 12,
  },
  ctaButtonsMobile: {
    flexDirection: 'column',
    width: '100%',
    maxWidth: 320,
  },
  ctaPrimary: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 8,
    backgroundColor: '#4CAF50',
    paddingHorizontal: 28,
    paddingVertical: 16,
    borderRadius: 50,
    minWidth: 200,
  },
  ctaPrimaryText: {
    fontSize: 16,
    fontWeight: '600',
    color: '#fff',
  },
  ctaSecondary: {
    alignItems: 'center',
    justifyContent: 'center',
    borderWidth: 1,
    borderColor: 'rgba(76, 175, 80, 0.3)',
    paddingHorizontal: 28,
    paddingVertical: 16,
    borderRadius: 50,
    minWidth: 200,
  },
  ctaSecondaryText: {
    fontSize: 16,
    fontWeight: '600',
    color: '#ccc',
  },
});
