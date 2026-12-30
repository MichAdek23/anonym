import { Stack, useRouter } from 'expo-router';
import {
  StyleSheet,
  Text,
  View,
  Image,
  TouchableOpacity,
  Platform,
  useWindowDimensions,
} from 'react-native';
import { Home, ArrowLeft } from 'lucide-react-native';

export default function NotFoundScreen() {
  const router = useRouter();
  const { width } = useWindowDimensions();
  const isWeb = Platform.OS === 'web';
  const isDesktop = width >= 768;

  return (
    <>
      <Stack.Screen options={{ title: 'Not Found', headerShown: false }} />
      <View style={styles.container}>
        {isWeb && (
          <View style={[styles.navbar, isDesktop && styles.navbarDesktop]}>
            <TouchableOpacity
              onPress={() => router.replace('/')}
              style={styles.navLeft}
            >
              <Image
                source={require('@/assets/m.png')}
                style={styles.navLogo}
                resizeMode="contain"
              />
              <Text style={styles.navBrand}>Manonym</Text>
            </TouchableOpacity>
          </View>
        )}

        <View style={styles.content}>
          <Image
            source={require('@/assets/m.png')}
            style={styles.logo}
            resizeMode="contain"
          />

          <Text style={styles.errorCode}>404</Text>
          <Text style={styles.title}>Page not found</Text>
          <Text style={styles.description}>
            The page you're looking for doesn't exist or has been moved.
          </Text>

          <TouchableOpacity
            style={styles.homeButton}
            onPress={() => router.replace('/')}
            activeOpacity={0.8}
          >
            <Home size={18} color="#fff" />
            <Text style={styles.homeButtonText}>Back to Home</Text>
          </TouchableOpacity>

          {!isWeb && (
            <TouchableOpacity
              style={styles.backLink}
              onPress={() => router.back()}
            >
              <ArrowLeft size={16} color="#888" />
              <Text style={styles.backLinkText}>Go back</Text>
            </TouchableOpacity>
          )}
        </View>
      </View>
    </>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: '#0a0a0a',
  },
  navbar: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    paddingHorizontal: 24,
    paddingTop: 20,
    paddingBottom: 16,
    borderBottomWidth: 1,
    borderBottomColor: 'rgba(255, 255, 255, 0.06)',
  },
  navbarDesktop: {
    paddingHorizontal: 40,
  },
  navLeft: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
  },
  navLogo: {
    width: 32,
    height: 32,
  },
  navBrand: {
    fontSize: 18,
    fontWeight: '700',
    color: '#fff',
    letterSpacing: 0.3,
  },
  content: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    padding: 24,
  },
  logo: {
    width: 64,
    height: 64,
    opacity: 0.15,
    marginBottom: 32,
  },
  errorCode: {
    fontSize: 80,
    fontWeight: '800',
    color: '#4CAF50',
    letterSpacing: -2,
    opacity: 0.8,
    marginBottom: 8,
  },
  title: {
    fontSize: 24,
    fontWeight: '700',
    color: '#fff',
    marginBottom: 12,
    textAlign: 'center',
  },
  description: {
    fontSize: 16,
    color: '#888',
    textAlign: 'center',
    lineHeight: 24,
    maxWidth: 360,
    marginBottom: 40,
  },
  homeButton: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    backgroundColor: '#4CAF50',
    paddingHorizontal: 28,
    paddingVertical: 14,
    borderRadius: 50,
  },
  homeButtonText: {
    fontSize: 16,
    fontWeight: '600',
    color: '#fff',
  },
  backLink: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    marginTop: 20,
    paddingVertical: 8,
  },
  backLinkText: {
    fontSize: 14,
    color: '#888',
  },
});
