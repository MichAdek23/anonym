import {
  View,
  Text,
  TouchableOpacity,
  StyleSheet,
  useWindowDimensions,
} from 'react-native';
import Animated, { FadeInDown } from 'react-native-reanimated';
import { ArrowRight } from 'lucide-react-native';
import { LinearGradient } from 'expo-linear-gradient';

const STEPS = [
  {
    number: '01',
    title: 'Create a Room',
    description: 'Set up an anonymous chat room in seconds. Choose how long your messages last.',
  },
  {
    number: '02',
    title: 'Share the Code',
    description: 'Send the unique 6-digit room code to anyone you want to invite.',
  },
  {
    number: '03',
    title: 'Chat Freely',
    description: 'Talk without identity or tracking. Messages expire automatically.',
  },
];

interface StepsSectionProps {
  onDownloadPress: () => void;
}

export function StepsSection({ onDownloadPress }: StepsSectionProps) {
  const { width } = useWindowDimensions();
  const isDesktop = width >= 1024;
  const isTablet = width >= 640;

  return (
    <View style={styles.container}>
      <View style={[styles.inner, { maxWidth: 1200 }]}>
        <Animated.Text entering={FadeInDown.duration(500).delay(100)} style={[styles.sectionTitle, isDesktop && styles.sectionTitleDesktop]}>
          How It Works
        </Animated.Text>
        <Animated.Text entering={FadeInDown.duration(500).delay(200)} style={styles.sectionSubtitle}>
          Start a private conversation in three simple steps
        </Animated.Text>

        <View style={[styles.stepsRow, !isTablet && styles.stepsRowMobile]}>
          {STEPS.map((step, index) => (
            <Animated.View key={index} entering={FadeInDown.duration(500).delay(300 + index * 150)} style={[styles.stepCard, isTablet && styles.stepCardFlex]}>
              <Text style={styles.stepNumber}>{step.number}</Text>
              <Text style={styles.stepTitle}>{step.title}</Text>
              <Text style={styles.stepDescription}>{step.description}</Text>
            </Animated.View>
          ))}
        </View>

        <Animated.View entering={FadeInDown.duration(600).delay(750)}>
          <LinearGradient
            colors={['#152415', '#0f1c0f']}
            style={styles.ctaBanner}
            start={{ x: 0, y: 0 }}
            end={{ x: 1, y: 1 }}
          >
            <View style={styles.ctaBannerContent}>
              <Text style={[styles.ctaTitle, isDesktop && styles.ctaTitleDesktop]}>
                Ready to chat without a trace?
              </Text>
              <Text style={styles.ctaSubtitle}>
                Download Manonym and start your first anonymous conversation in under 30 seconds.
              </Text>
              <View style={[styles.ctaButtons, !isTablet && styles.ctaButtonsMobile]}>
                <TouchableOpacity
                  style={styles.ctaPrimary}
                  onPress={onDownloadPress}
                  activeOpacity={0.8}
                >
                  <Text style={styles.ctaPrimaryText}>Download for iOS</Text>
                  <ArrowRight size={18} color="#fff" />
                </TouchableOpacity>
                <TouchableOpacity
                  style={styles.ctaSecondary}
                  onPress={onDownloadPress}
                  activeOpacity={0.8}
                >
                  <Text style={styles.ctaSecondaryText}>Get on Android</Text>
                </TouchableOpacity>
              </View>
            </View>
          </LinearGradient>
        </Animated.View>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    backgroundColor: '#0a0a0a',
    paddingVertical: 80,
    paddingHorizontal: 24,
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
    backgroundColor: '#111',
    borderWidth: 1,
    borderColor: '#1a1a1a',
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
