import {
  View,
  Text,
  TouchableOpacity,
  Image,
  StyleSheet,
  useWindowDimensions,
} from 'react-native';
import { useRouter } from 'expo-router';
import { AnimatedSpiral } from './AnimatedSpiral';

export function LandingFooter() {
  const { width } = useWindowDimensions();
  const isDesktop = width >= 1024;
  const router = useRouter();

  return (
    <View style={styles.container}>
      <AnimatedSpiral
        size={300}
        opacity={0.22}
        strokeWidth={1.2}
        top="5%"
        right="2%"
        duration={60}
        direction="clockwise"
        turns={4}
      />

      <View style={[styles.inner, { maxWidth: 1200 }]}>
        <View style={styles.divider} />

        <View style={[styles.content, isDesktop && styles.contentDesktop]}>
          <View style={styles.brandSection}>
            <View style={styles.brandRow}>
              <Image
                source={require('@/assets/m.png')}
                style={styles.logo}
                resizeMode="contain"
              />
              <Text style={styles.brandName}>Manonym</Text>
            </View>
            <Text style={styles.brandDescription}>
              Anonymous messaging platform.{'\n'}No accounts. No tracking. Just
              pure, private communication.
            </Text>
          </View>

          <View style={styles.linksSection}>
            <Text style={styles.linksTitle}>Legal</Text>
            <TouchableOpacity onPress={() => router.push('/legal/privacy')}>
              <Text style={styles.linkText}>Privacy Policy</Text>
            </TouchableOpacity>
            <TouchableOpacity
              onPress={() => router.push('/legal/child-safety')}
            >
              <Text style={styles.linkText}>Child Safety</Text>
            </TouchableOpacity>
            <TouchableOpacity onPress={() => router.push('/legal/terms')}>
              <Text style={styles.linkText}>Terms of Service</Text>
            </TouchableOpacity>
          </View>
        </View>

        <View style={styles.bottomBar}>
          <Text style={styles.copyright}>
            2026 Manonym. All rights reserved.
          </Text>
        </View>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    backgroundColor: '#0a0a0a',
    paddingHorizontal: 24,
    paddingBottom: 32,
    position: 'relative',
    overflow: 'hidden',
  },
  inner: {
    alignSelf: 'center',
    width: '100%',
  },
  divider: {
    height: 1,
    backgroundColor: '#1a1a1a',
    marginBottom: 40,
  },
  content: {
    gap: 32,
    marginBottom: 40,
  },
  contentDesktop: {
    flexDirection: 'row',
    justifyContent: 'space-between',
  },
  brandSection: {
    maxWidth: 320,
  },
  brandRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
    marginBottom: 12,
  },
  logo: {
    width: 28,
    height: 28,
  },
  brandName: {
    fontSize: 18,
    fontWeight: '700',
    color: '#fff',
  },
  brandDescription: {
    fontSize: 14,
    color: '#666',
    lineHeight: 22,
  },
  linksSection: {
    gap: 10,
  },
  linksTitle: {
    fontSize: 13,
    fontWeight: '600',
    color: '#666',
    marginBottom: 4,
    textTransform: 'uppercase',
    letterSpacing: 1,
  },
  linkText: {
    fontSize: 14,
    color: '#aaa',
    paddingVertical: 2,
  },
  bottomBar: {
    borderTopWidth: 1,
    borderTopColor: '#1a1a1a',
    paddingTop: 20,
  },
  copyright: {
    fontSize: 13,
    color: '#444',
    textAlign: 'center',
  },
});
