import { ReactNode } from 'react';
import {
  ActivityIndicator,
  Image,
  Pressable,
  StyleSheet,
  Text,
  View,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { colors } from '@/lib/theme';

interface NoticeProps {
  title?: string;
  body?: string;
  action?: { label: string; onPress: () => void };
  loading?: boolean;
  children?: ReactNode;
}

/** A whole screen with one thing to say. */
export function Notice({
  title,
  body,
  action,
  loading,
  children,
}: NoticeProps) {
  return (
    <SafeAreaView style={styles.container}>
      {loading ? (
        <ActivityIndicator size="large" color={colors.primary} />
      ) : (
        <Image
          source={require('@/assets/m.png')}
          style={styles.logo}
          resizeMode="contain"
        />
      )}
      {title && (
        <Text style={styles.title} accessibilityRole="header">
          {title}
        </Text>
      )}
      {body && <Text style={styles.body}>{body}</Text>}
      {children}
      {action && (
        <Pressable
          style={styles.button}
          onPress={action.onPress}
          accessibilityRole="button"
        >
          <Text style={styles.buttonText}>{action.label}</Text>
        </Pressable>
      )}
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    padding: 28,
    backgroundColor: colors.bg,
  },
  logo: { width: 64, height: 64, opacity: 0.35 },
  title: {
    color: colors.text,
    fontSize: 23,
    fontWeight: '700',
    textAlign: 'center',
    marginTop: 20,
  },
  body: {
    color: colors.textMuted,
    fontSize: 16,
    lineHeight: 23,
    textAlign: 'center',
    marginTop: 8,
    maxWidth: 340,
  },
  button: {
    height: 50,
    paddingHorizontal: 28,
    justifyContent: 'center',
    borderRadius: 25,
    backgroundColor: colors.primary,
    marginTop: 28,
  },
  buttonText: { color: colors.onPrimary, fontSize: 16, fontWeight: '700' },
});
