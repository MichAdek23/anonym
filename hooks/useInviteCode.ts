import { Platform } from 'react-native';
import { useLocalSearchParams } from 'expo-router';
import { readCode } from '@/lib/crypto';

/** The code from an invite link: `/join#CODE`, or `/join/CODE` when typed that way. */
export function useInviteCode(): string | null {
  const params = useLocalSearchParams<{ code?: string; '#'?: string }>();
  const hash =
    params['#'] ??
    (Platform.OS === 'web' && typeof window !== 'undefined'
      ? window.location.hash
      : '');
  return readCode(params.code ?? hash.replace(/^#/, ''));
}
