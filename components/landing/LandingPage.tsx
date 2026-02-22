import { useState, useCallback } from 'react';
import { ScrollView, StyleSheet, NativeSyntheticEvent, NativeScrollEvent, View } from 'react-native';
import { HeroSection } from './HeroSection';
import { FeaturesSection } from './FeaturesSection';
import { StepsSection } from './StepsSection';
import { LandingFooter } from './LandingFooter';
import { FloatingNavbar } from './FloatingNavbar';
import { WaitlistModal } from '@/components/WaitlistModal';
import { WebAdBanner, AdSidebar } from '@/components/WebAdBanner';

const SCROLL_THRESHOLD = 120;

export function LandingPage() {
  const [showFloatingNav, setShowFloatingNav] = useState(false);
  const [waitlistVisible, setWaitlistVisible] = useState(false);

  const openWaitlist = useCallback(() => setWaitlistVisible(true), []);

  const handleScroll = useCallback((event: NativeSyntheticEvent<NativeScrollEvent>) => {
    const offsetY = event.nativeEvent.contentOffset.y;
    setShowFloatingNav(offsetY > SCROLL_THRESHOLD);
  }, []);

  return (
    <View style={styles.container}>
      <AdSidebar side="left" adSlot="LANDING_LEFT_SLOT" />
      <AdSidebar side="right" adSlot="LANDING_RIGHT_SLOT" />
      <ScrollView
        style={styles.scroll}
        showsVerticalScrollIndicator={false}
        onScroll={handleScroll}
        scrollEventThrottle={16}
      >
        <HeroSection onDownloadPress={openWaitlist} />
        <FeaturesSection />
        <WebAdBanner variant="banner" adSlot="LANDING_MOBILE_SLOT" />
        <StepsSection onDownloadPress={openWaitlist} />
        <LandingFooter />
      </ScrollView>
      <FloatingNavbar visible={showFloatingNav} onDownloadPress={openWaitlist} />
      <WaitlistModal visible={waitlistVisible} onClose={() => setWaitlistVisible(false)} />
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: '#0a0a0a',
  },
  scroll: {
    flex: 1,
  },
});
