import { useCallback, useEffect, useState } from 'react';
import { StyleSheet, Text, View } from 'react-native';
import { useRouter } from 'expo-router';
import { Clock, EyeOff, MessageSquare } from 'lucide-react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { Button } from '@/components/ui/Button';
import { Notice } from '@/components/ui/Notice';
import { TermsNote } from '@/components/ui/TermsNote';
import { useInviteCode } from '@/hooks/useInviteCode';
import { ApiError, errorMessage } from '@/lib/api';
import { formatTimeLeft } from '@/lib/dateUtils';
import { OpenedLink, openLink, startConversation } from '@/lib/rooms';
import { acceptTerms } from '@/lib/safety';
import { colors } from '@/lib/theme';

export default function DmLinkScreen() {
  const router = useRouter();
  const code = useInviteCode();
  const [link, setLink] = useState<OpenedLink | null>(null);
  const [problem, setProblem] = useState<{
    title: string;
    body: string;
    retry?: boolean;
  } | null>(null);
  const [starting, setStarting] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const load = useCallback(async () => {
    setProblem(null);
    if (!code) {
      setProblem({
        title: 'This link is incomplete',
        body: 'Ask for it again.',
      });
      return;
    }
    try {
      setLink(await openLink(code));
    } catch (e) {
      setProblem(
        e instanceof ApiError && e.status === 404
          ? {
              title: 'This link has expired',
              body: 'It no longer takes messages.',
            }
          : {
              title: 'Couldn’t open the link',
              body: errorMessage(e),
              retry: true,
            },
      );
    }
  }, [code]);

  useEffect(() => {
    load();
  }, [load]);

  const goToStart = {
    label: 'Go to start',
    onPress: () => router.replace('/open'),
  };

  if (problem) {
    return (
      <Notice
        title={problem.title}
        body={problem.body}
        action={
          problem.retry ? { label: 'Try again', onPress: load } : goToStart
        }
      />
    );
  }
  if (!link) return <Notice loading />;
  if (link.isOwn) {
    return (
      <Notice
        title="This is your own link"
        body="Share it, and messages from people who open it arrive in your inbox."
        action={{
          label: 'Open inbox',
          onPress: () => router.replace('/inbox'),
        }}
      />
    );
  }
  if (!link.active && !link.existing) {
    return (
      <Notice
        title={`${link.name ?? 'This link'} is paused`}
        body="It isn’t taking new messages right now. Try again later."
        action={goToStart}
      />
    );
  }

  const start = async () => {
    setStarting(true);
    setError(null);
    try {
      await acceptTerms();
      const room = await startConversation(link);
      router.replace(`/chat/${room.id}`);
    } catch (e) {
      setError(errorMessage(e));
      setStarting(false);
    }
  };

  return (
    <SafeAreaView style={styles.container}>
      <View style={styles.card}>
        <View style={styles.avatar}>
          <MessageSquare size={28} color={colors.primary} />
        </View>
        <Text style={styles.title} accessibilityRole="header">
          {link.name ?? 'Someone'} wants to hear from you
        </Text>
        <View style={styles.row}>
          <EyeOff size={18} color={colors.textMuted} />
          <Text style={styles.rowText}>
            They won’t see who you are. There’s nothing to sign up for.
          </Text>
        </View>
        <View style={styles.row}>
          <Clock size={18} color={colors.textMuted} />
          <Text style={styles.rowText}>
            The chat disappears within{' '}
            {formatTimeLeft(link.expiresAt) ?? 'a minute'}.
          </Text>
        </View>
        {error && (
          <Text style={styles.error} accessibilityRole="alert">
            {error}
          </Text>
        )}
        <Button
          label={link.existing ? 'Continue your chat' : 'Write anonymously'}
          onPress={start}
          loading={starting}
          style={styles.button}
        />
        <TermsNote />
      </View>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    padding: 20,
    backgroundColor: colors.bg,
  },
  card: {
    width: '100%',
    maxWidth: 420,
    backgroundColor: colors.surface,
    borderRadius: 24,
    padding: 26,
  },
  avatar: {
    width: 62,
    height: 62,
    borderRadius: 31,
    alignSelf: 'center',
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: colors.primarySoft,
  },
  title: {
    color: colors.text,
    fontSize: 22,
    lineHeight: 29,
    fontWeight: '700',
    textAlign: 'center',
    marginTop: 16,
    marginBottom: 22,
  },
  row: { flexDirection: 'row', gap: 12, marginBottom: 12 },
  rowText: { flex: 1, color: colors.textMuted, fontSize: 15, lineHeight: 21 },
  error: { color: colors.danger, fontSize: 14, marginTop: 6 },
  button: { marginTop: 14 },
});
