import { ScrollView, StyleSheet } from 'react-native';
import { HeroSection } from './HeroSection';
import { FeaturesSection } from './FeaturesSection';
import { StepsSection } from './StepsSection';
import { LandingFooter } from './LandingFooter';

export function LandingPage() {
  return (
    <ScrollView style={styles.container} showsVerticalScrollIndicator={false}>
      <HeroSection />
      <FeaturesSection />
      <StepsSection />
      <LandingFooter />
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: '#0a0a0a',
  },
});
