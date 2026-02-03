import { Platform } from 'react-native';

export const ADMOB_BANNER_AD_UNIT = 'ca-app-pub-9427942116395472/4625761125';

export const AD_UNITS = {
  banner: ADMOB_BANNER_AD_UNIT,
};

export async function initializeAdMob() {
  if (Platform.OS === 'web') {
    console.log('AdMob not available on web platform');
    return;
  }

  try {
    const mobileAds = require('react-native-google-mobile-ads').default;
    await mobileAds().initialize();
    console.log('AdMob initialized successfully');
  } catch (error) {
    console.log('AdMob initialization failed:', error);
  }
}
