import {
  View,
  Text,
  Image,
  TouchableOpacity,
  StyleSheet,
  useWindowDimensions,
  Animated,
} from 'react-native';
import { useEffect, useRef } from 'react';
import { useRouter } from 'expo-router';
import { Monitor } from 'lucide-react-native';

interface FloatingNavbarProps {
  visible: boolean;
  onDownloadPress: () => void;
}

export function FloatingNavbar({
  visible,
  onDownloadPress,
}: FloatingNavbarProps) {
  const { width } = useWindowDimensions();
  const isTablet = width >= 640;
  const router = useRouter();
  const translateY = useRef(new Animated.Value(-80)).current;
  const opacity = useRef(new Animated.Value(0)).current;

  useEffect(() => {
    Animated.parallel([
      Animated.timing(translateY, {
        toValue: visible ? 0 : -80,
        duration: 300,
        useNativeDriver: true,
      }),
      Animated.timing(opacity, {
        toValue: visible ? 1 : 0,
        duration: 300,
        useNativeDriver: true,
      }),
    ]).start();
  }, [visible]);

  return (
    <Animated.View
      style={[
        styles.wrapper,
        {
          transform: [{ translateY }],
          opacity,
        },
      ]}
      pointerEvents={visible ? 'auto' : 'none'}
    >
      <View style={[styles.container, isTablet && styles.containerTablet]}>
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
              <Monitor size={15} color="#aaa" />
              <Text style={styles.navLinkText}>Use in Browser</Text>
            </TouchableOpacity>
          )}
          <TouchableOpacity
            style={styles.downloadBtn}
            onPress={onDownloadPress}
            activeOpacity={0.8}
          >
            <Text style={styles.downloadBtnText}>Download</Text>
          </TouchableOpacity>
        </View>
      </View>
    </Animated.View>
  );
}

const styles = StyleSheet.create({
  wrapper: {
    position: 'absolute',
    top: 0,
    left: 0,
    right: 0,
    zIndex: 100,
    alignItems: 'center',
    paddingTop: 12,
    paddingHorizontal: 16,
  },
  container: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    backgroundColor: 'rgba(18, 18, 18, 0.85)',
    borderWidth: 1,
    borderColor: 'rgba(255, 255, 255, 0.08)',
    borderRadius: 50,
    paddingHorizontal: 20,
    paddingVertical: 10,
    width: '100%',
    maxWidth: 700,
    backdropFilter: 'blur(20px)',
  },
  containerTablet: {
    paddingHorizontal: 24,
  },
  navLeft: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
  },
  navLogo: {
    width: 28,
    height: 28,
  },
  navBrand: {
    fontSize: 16,
    fontWeight: '700',
    color: '#fff',
    letterSpacing: 0.3,
  },
  navRight: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
  },
  navTextLink: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 5,
    paddingVertical: 6,
    paddingHorizontal: 10,
  },
  navLinkText: {
    fontSize: 13,
    color: '#aaa',
    fontWeight: '500',
  },
  downloadBtn: {
    backgroundColor: '#4CAF50',
    paddingHorizontal: 18,
    paddingVertical: 8,
    borderRadius: 50,
  },
  downloadBtnText: {
    fontSize: 13,
    fontWeight: '600',
    color: '#fff',
  },
});
