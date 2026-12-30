import { Platform } from 'react-native';
import { HomeScreen } from '@/components/HomeScreen';
import { LandingPage } from '@/components/landing/LandingPage';
import { useSEO } from '@/lib/useSEO';

export default function IndexScreen() {
  useSEO({
    title:
      'Manonym - Anonymous Messaging | Private Conversations, Zero Footprint',
    description:
      'Experience truly anonymous messaging with Manonym. No accounts, no tracking, no trace. Create self-destructing chat rooms and communicate privately. Free on iOS, Android, and web.',
    path: '/',
    keywords:
      'anonymous messaging, private chat, encrypted messaging, self-destructing messages, anonymous chat rooms, secure communication, no tracking, privacy messaging app, disappearing messages, secret chat, anonymous text, untraceable messaging, no sign up chat',
  });

  if (Platform.OS === 'web') {
    return <LandingPage />;
  }
  return <HomeScreen />;
}
