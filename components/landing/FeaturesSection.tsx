import { View, Text, StyleSheet, useWindowDimensions } from 'react-native';
import Animated, { FadeInDown } from 'react-native-reanimated';
import { UserX, Clock, EyeOff, Lock, Zap, Smartphone } from 'lucide-react-native';

const FEATURES = [
  {
    icon: UserX,
    title: 'Zero Identity',
    description: 'No email, phone, or sign-up needed. Start chatting instantly with complete anonymity.',
  },
  {
    icon: Clock,
    title: 'Self-Destructing',
    description: 'Set your timer. Messages vanish automatically, leaving no digital trace behind.',
  },
  {
    icon: EyeOff,
    title: 'Screenshot Blocking',
    description: 'Built-in screen capture protection prevents others from saving your conversations.',
  },
  {
    icon: Lock,
    title: 'End-to-End Private',
    description: 'Your messages stay between you and your chat partners. We never see your content.',
  },
  {
    icon: Zap,
    title: 'Real-Time Sync',
    description: 'Instant message delivery with live updates. Fast, reliable, and always connected.',
  },
  {
    icon: Smartphone,
    title: 'Cross-Platform',
    description: 'Works on iOS, Android, and web. Same privacy experience on every device.',
  },
];

export function FeaturesSection() {
  const { width } = useWindowDimensions();
  const isDesktop = width >= 1024;
  const isTablet = width >= 640;

  const cardWidth = isDesktop ? '30%' : isTablet ? '46%' : '100%';

  return (
    <View style={styles.container}>
      <View style={[styles.inner, { maxWidth: 1200 }]}>
        <Animated.Text entering={FadeInDown.duration(500).delay(100)} style={[styles.sectionTitle, isDesktop && styles.sectionTitleDesktop]}>
          Built for Privacy
        </Animated.Text>
        <Animated.Text entering={FadeInDown.duration(500).delay(200)} style={styles.sectionSubtitle}>
          Every feature designed to keep your conversations truly private
        </Animated.Text>

        <View style={styles.grid}>
          {FEATURES.map((feature, index) => {
            const IconComponent = feature.icon;
            return (
              <Animated.View key={index} entering={FadeInDown.duration(500).delay(300 + index * 100)} style={[styles.card, { width: cardWidth as any }]}>
                <View style={styles.iconContainer}>
                  <IconComponent size={24} color="#4CAF50" />
                </View>
                <Text style={styles.cardTitle}>{feature.title}</Text>
                <Text style={styles.cardDescription}>{feature.description}</Text>
              </Animated.View>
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
    backgroundColor: '#111',
    borderWidth: 1,
    borderColor: '#1a1a1a',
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
