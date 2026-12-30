import {
  View,
  Text,
  Image,
  TouchableOpacity,
  StyleSheet,
  useWindowDimensions,
  Animated,
  Platform,
} from 'react-native';
import { useEffect, useRef, useState, useCallback } from 'react';
import { useRouter } from 'expo-router';
import { LinearGradient } from 'expo-linear-gradient';
import { ArrowRight, Monitor } from 'lucide-react-native';
import { AnimatedSpiral } from './AnimatedSpiral';

interface HeroSectionProps {
  onDownloadPress: () => void;
}

export function HeroSection({ onDownloadPress }: HeroSectionProps) {
  const { width, height } = useWindowDimensions();
  const isDesktop = width >= 1024;
  const isTablet = width >= 640;
  const router = useRouter();

  const glowX = useRef(new Animated.Value(0)).current;
  const glowY = useRef(new Animated.Value(0)).current;
  const glowScale = useRef(new Animated.Value(1)).current;

  const fadeValues = [
    useRef(new Animated.Value(0)).current,
    useRef(new Animated.Value(0)).current,
    useRef(new Animated.Value(0)).current,
    useRef(new Animated.Value(0)).current,
  ];
  const slideValues = [
    useRef(new Animated.Value(24)).current,
    useRef(new Animated.Value(24)).current,
    useRef(new Animated.Value(24)).current,
    useRef(new Animated.Value(24)).current,
  ];

  useEffect(() => {
    fadeValues.forEach((anim, i) => {
      Animated.timing(anim, {
        toValue: 1,
        duration: 600,
        delay: i * 150,
        useNativeDriver: true,
      }).start();
    });
    slideValues.forEach((anim, i) => {
      Animated.timing(anim, {
        toValue: 0,
        duration: 600,
        delay: i * 150,
        useNativeDriver: true,
      }).start();
    });
  }, []);

  useEffect(() => {
    if (Platform.OS !== 'web') return;

    const MAX_OFFSET = 60;

    const handleMouseMove = (e: MouseEvent) => {
      const nx = (e.clientX / window.innerWidth - 0.5) * 2;
      const ny = (e.clientY / window.innerHeight - 0.5) * 2;

      Animated.spring(glowX, {
        toValue: nx * MAX_OFFSET,
        useNativeDriver: true,
        tension: 40,
        friction: 15,
      }).start();

      Animated.spring(glowY, {
        toValue: ny * MAX_OFFSET,
        useNativeDriver: true,
        tension: 40,
        friction: 15,
      }).start();

      const dist = Math.sqrt(nx * nx + ny * ny);
      Animated.spring(glowScale, {
        toValue: 1 + dist * 0.15,
        useNativeDriver: true,
        tension: 40,
        friction: 15,
      }).start();
    };

    window.addEventListener('mousemove', handleMouseMove);
    return () => window.removeEventListener('mousemove', handleMouseMove);
  }, []);

  const animatedStyle = (index: number) => ({
    opacity: fadeValues[index],
    transform: [{ translateY: slideValues[index] }],
  });

  return (
    <LinearGradient
      colors={['#0a0a0a', '#0d1a0d', '#0a0a0a']}
      locations={[0, 0.5, 1]}
      style={[
        styles.outer,
        Platform.OS === 'web' ? { height: height } : { minHeight: height },
      ]}
    >
      <AnimatedSpiral
        size={700}
        opacity={0.12}
        strokeWidth={1.5}
        top="2%"
        right="0%"
        duration={40}
        direction="clockwise"
        turns={8}
      />
      <AnimatedSpiral
        size={500}
        opacity={0.08}
        strokeWidth={1.2}
        bottom="5%"
        left="0%"
        duration={55}
        direction="counterclockwise"
        turns={5}
      />

      <Animated.View
        style={[
          styles.glowOuter,
          {
            transform: [
              { translateX: glowX },
              { translateY: glowY },
              { scale: glowScale },
            ],
          },
        ]}
      >
        <View style={styles.glow} />
      </Animated.View>

      <View
        style={[
          styles.navbar,
          { maxWidth: 1200, alignSelf: 'center' as const, width: '100%' },
        ]}
      >
        <View style={styles.navLeft}>
          <Image
            source={require('@/assets/m.png')}
            style={styles.navLogo}
            resizeMode="contain"
          />
          <Text style={styles.navBrand}>Manonym</Text>
        </View>
        <View style={styles.navRight}>
          {isTablet && (
            <TouchableOpacity
              onPress={() => router.push('/open')}
              style={styles.navTextLink}
            >
              <Monitor size={16} color="#aaa" />
              <Text style={styles.navLinkText}>Use in Browser</Text>
            </TouchableOpacity>
          )}
          <TouchableOpacity
            style={styles.downloadNavBtn}
            onPress={onDownloadPress}
          >
            <Text style={styles.downloadNavBtnText}>Download</Text>
          </TouchableOpacity>
        </View>
      </View>

      <View style={[styles.heroContent, { maxWidth: isDesktop ? 800 : 600 }]}>
        <Animated.View style={[styles.badge, animatedStyle(0)]}>
          <View style={styles.badgeDot} />
          <Text style={styles.badgeText}>100% Anonymous</Text>
        </Animated.View>

        <Animated.Text
          style={[
            styles.headline,
            isDesktop && styles.headlineDesktop,
            isTablet && !isDesktop && styles.headlineTablet,
            animatedStyle(1),
          ]}
        >
          Private conversations.{'\n'}Zero footprint.
        </Animated.Text>

        <Animated.Text
          style={[
            styles.subtitle,
            isDesktop && styles.subtitleDesktop,
            animatedStyle(2),
          ]}
        >
          Experience truly anonymous messaging. No accounts, no tracking, no
          trace. Your conversations disappear on your terms.
        </Animated.Text>

        <Animated.View style={[styles.ctaContainer, animatedStyle(3)]}>
          <View style={[styles.ctaRow, !isTablet && styles.ctaRowMobile]}>
            <TouchableOpacity
              style={styles.primaryCta}
              onPress={onDownloadPress}
              activeOpacity={0.8}
            >
              <Text style={styles.primaryCtaText}>Download for iOS</Text>
              <ArrowRight size={18} color="#fff" />
            </TouchableOpacity>
            <TouchableOpacity
              style={styles.secondaryCta}
              onPress={onDownloadPress}
              activeOpacity={0.8}
            >
              <Text style={styles.secondaryCtaText}>Get on Android</Text>
            </TouchableOpacity>
          </View>

          {!isTablet && (
            <TouchableOpacity
              onPress={() => router.push('/open')}
              style={styles.browserLink}
            >
              <Monitor size={14} color="#888" />
              <Text style={styles.browserLinkText}>Or use in browser</Text>
            </TouchableOpacity>
          )}

          <Text style={styles.freeNote}>Free to use. No sign-up required.</Text>
        </Animated.View>
      </View>
    </LinearGradient>
  );
}

const styles = StyleSheet.create({
  outer: {
    position: 'relative',
    overflow: 'hidden',
  },
  glowOuter: {
    position: 'absolute',
    top: '15%',
    left: '50%',
    width: 700,
    height: 700,
    marginLeft: -350,
  },
  glow: {
    width: 700,
    height: 700,
    borderRadius: 350,
    backgroundColor: '#4CAF50',
    opacity: 0.06,
  },
  navbar: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    paddingHorizontal: 24,
    paddingTop: 20,
    paddingBottom: 16,
  },
  navLeft: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
  },
  navLogo: {
    width: 36,
    height: 36,
  },
  navBrand: {
    fontSize: 20,
    fontWeight: '700',
    color: '#fff',
    letterSpacing: 0.5,
  },
  navRight: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 16,
  },
  navTextLink: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    paddingVertical: 8,
    paddingHorizontal: 12,
  },
  navLinkText: {
    fontSize: 14,
    color: '#aaa',
    fontWeight: '500',
  },
  downloadNavBtn: {
    backgroundColor: '#4CAF50',
    paddingHorizontal: 20,
    paddingVertical: 10,
    borderRadius: 50,
  },
  downloadNavBtnText: {
    fontSize: 14,
    fontWeight: '600',
    color: '#fff',
  },
  heroContent: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    paddingHorizontal: 24,
    alignSelf: 'center',
    width: '100%',
  },
  badge: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    backgroundColor: 'rgba(76, 175, 80, 0.1)',
    borderWidth: 1,
    borderColor: 'rgba(76, 175, 80, 0.2)',
    paddingHorizontal: 16,
    paddingVertical: 8,
    borderRadius: 20,
    marginBottom: 32,
  },
  badgeDot: {
    width: 8,
    height: 8,
    borderRadius: 4,
    backgroundColor: '#4CAF50',
  },
  badgeText: {
    fontSize: 14,
    fontWeight: '600',
    color: '#4CAF50',
  },
  headline: {
    fontSize: 36,
    fontWeight: '800',
    color: '#fff',
    textAlign: 'center',
    lineHeight: 44,
    marginBottom: 24,
    letterSpacing: -0.5,
  },
  headlineDesktop: {
    fontSize: 64,
    lineHeight: 74,
  },
  headlineTablet: {
    fontSize: 48,
    lineHeight: 58,
  },
  subtitle: {
    fontSize: 16,
    color: '#999',
    textAlign: 'center',
    lineHeight: 26,
    marginBottom: 40,
    maxWidth: 500,
  },
  subtitleDesktop: {
    fontSize: 20,
    lineHeight: 32,
    maxWidth: 600,
  },
  ctaContainer: {
    alignItems: 'center',
  },
  ctaRow: {
    flexDirection: 'row',
    gap: 12,
    marginBottom: 16,
  },
  ctaRowMobile: {
    flexDirection: 'column',
    width: '100%',
    maxWidth: 320,
  },
  primaryCta: {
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
  primaryCtaText: {
    fontSize: 16,
    fontWeight: '600',
    color: '#fff',
  },
  secondaryCta: {
    alignItems: 'center',
    justifyContent: 'center',
    borderWidth: 1,
    borderColor: '#333',
    paddingHorizontal: 28,
    paddingVertical: 16,
    borderRadius: 50,
    minWidth: 200,
  },
  secondaryCtaText: {
    fontSize: 16,
    fontWeight: '600',
    color: '#ccc',
  },
  browserLink: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    marginBottom: 8,
    paddingVertical: 8,
  },
  browserLinkText: {
    fontSize: 14,
    color: '#888',
  },
  freeNote: {
    fontSize: 13,
    color: '#555',
    marginTop: 8,
  },
});
