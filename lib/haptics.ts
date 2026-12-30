import { Platform } from 'react-native';
import * as Haptics from 'expo-haptics';

export function tapFeedback(strength: 'light' | 'medium' = 'light') {
  if (Platform.OS === 'web') return;
  Haptics.impactAsync(
    strength === 'light'
      ? Haptics.ImpactFeedbackStyle.Light
      : Haptics.ImpactFeedbackStyle.Medium,
  ).catch(() => {});
}
