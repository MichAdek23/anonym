import { StyleSheet, Text } from 'react-native';
import { Link } from 'expo-router';
import { colors } from '@/lib/theme';

export function TermsNote() {
  return (
    <Text style={styles.text}>
      By continuing you confirm you’re 18 or older and agree to the{' '}
      <Link href="/legal/terms" style={styles.link}>
        Terms
      </Link>{' '}
      and{' '}
      <Link href="/legal/privacy" style={styles.link}>
        Privacy Policy
      </Link>
      .
    </Text>
  );
}

const styles = StyleSheet.create({
  text: {
    color: colors.textMuted,
    fontSize: 13,
    lineHeight: 19,
    textAlign: 'center',
    marginTop: 14,
  },
  link: { color: colors.text, textDecorationLine: 'underline' },
});
