import { useState, useCallback } from 'react';
import {
  Linking,
  ScrollView,
  StyleSheet,
  NativeSyntheticEvent,
  NativeScrollEvent,
  View,
} from 'react-native';
import { HeroSection } from './HeroSection';
import { FeaturesSection } from './FeaturesSection';
import { StepsSection } from './StepsSection';
import { LandingFooter } from './LandingFooter';
import { FloatingNavbar } from './FloatingNavbar';
import { PLAY_STORE_URL } from '@/lib/config';

const openPlayStore = () => Linking.openURL(PLAY_STORE_URL);

const SCROLL_THRESHOLD = 120;

export function LandingPage() {
  const [showFloatingNav, setShowFloatingNav] = useState(false);

  const handleScroll = useCallback(
    (event: NativeSyntheticEvent<NativeScrollEvent>) => {
      const offsetY = event.nativeEvent.contentOffset.y;
      setShowFloatingNav(offsetY > SCROLL_THRESHOLD);
    },
    [],
  );

  return (
    <View style={styles.container}>
      <ScrollView
        style={styles.scroll}
        showsVerticalScrollIndicator={false}
        onScroll={handleScroll}
        scrollEventThrottle={16}
      >
        <HeroSection onDownloadPress={openPlayStore} />
        <FeaturesSection />
        <StepsSection onDownloadPress={openPlayStore} />
        <LandingFooter />
      </ScrollView>
      <FloatingNavbar
        visible={showFloatingNav}
        onDownloadPress={openPlayStore}
      />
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
