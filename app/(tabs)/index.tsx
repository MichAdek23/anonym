import { Platform } from 'react-native';
import { HomeScreen } from '@/components/HomeScreen';
import { LandingPage } from '@/components/landing/LandingPage';

export default function IndexScreen() {
  if (Platform.OS === 'web') {
    return <LandingPage />;
  }
  return <HomeScreen />;
}
