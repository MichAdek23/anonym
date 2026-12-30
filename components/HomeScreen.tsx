import { ReactNode, useEffect, useState } from 'react';
import {
  Image,
  Platform,
  Pressable,
  StyleSheet,
  Text,
  TextInput,
  View,
} from 'react-native';
import * as Clipboard from 'expo-clipboard';
import { useRouter } from 'expo-router';
import {
  Check,
  Copy,
  Inbox,
  Link,
  LogIn,
  Plus,
  Settings,
} from 'lucide-react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { RoomList } from '@/components/RoomList';
import { Button } from '@/components/ui/Button';
import { KeyboardScrollView } from '@/components/ui/Keyboard';
import { HoursPicker } from '@/components/ui/HoursPicker';
import { ApiError, errorMessage } from '@/lib/api';
import { dmUrl } from '@/lib/config';
import { CODE_LENGTH, formatCode, normalizeCode, readCode } from '@/lib/crypto';
import { createLink, createRoom, joinRoom } from '@/lib/rooms';
import { colors } from '@/lib/theme';
import { SavedLink } from '@/types/chat';

export function HomeScreen() {
  const router = useRouter();
  return (
    <SafeAreaView style={styles.container} edges={['top', 'left', 'right']}>
      <KeyboardScrollView contentContainerStyle={styles.scroll}>
        <View style={styles.content}>
          {Platform.OS === 'web' && (
            <View style={styles.nav}>
              <NavLink label="Inbox" onPress={() => router.push('/inbox')}>
                <Inbox size={18} color={colors.textMuted} />
              </NavLink>
              <NavLink
                label="Settings"
                onPress={() => router.push('/settings')}
              >
                <Settings size={18} color={colors.textMuted} />
              </NavLink>
            </View>
          )}
          <View style={styles.header}>
            <Image
              source={require('@/assets/m.png')}
              style={styles.logo}
              resizeMode="contain"
            />
            <Text style={styles.tagline}>
              Private rooms with no accounts. Everything disappears on its own.
            </Text>
          </View>
          <RoomList />
          <CreateCard />
          <JoinCard />
          <DmLinkCard />
        </View>
      </KeyboardScrollView>
    </SafeAreaView>
  );
}

function NavLink({
  label,
  onPress,
  children,
}: {
  label: string;
  onPress: () => void;
  children: ReactNode;
}) {
  return (
    <Pressable
      style={styles.navLink}
      onPress={onPress}
      accessibilityRole="link"
    >
      {children}
      <Text style={styles.navText}>{label}</Text>
    </Pressable>
  );
}

function Card({
  title,
  body,
  children,
}: {
  title: string;
  body: string;
  children: ReactNode;
}) {
  return (
    <View style={styles.card}>
      <Text style={styles.cardTitle} accessibilityRole="header">
        {title}
      </Text>
      <Text style={styles.cardBody}>{body}</Text>
      {children}
    </View>
  );
}

function ErrorText({ children }: { children: string | null }) {
  if (!children) return null;
  return (
    <Text style={styles.error} accessibilityRole="alert">
      {children}
    </Text>
  );
}

function CreateCard() {
  const router = useRouter();
  const [hours, setHours] = useState(24);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const create = async () => {
    setBusy(true);
    setError(null);
    try {
      const room = await createRoom(hours);
      router.push(`/chat/${room.id}`);
    } catch (e) {
      setError(errorMessage(e));
    } finally {
      setBusy(false);
    }
  };

  return (
    <Card
      title="Start a room"
      body="You get a code and a link to invite people with."
    >
      <HoursPicker
        label="Self-destructs after"
        value={hours}
        onChange={setHours}
      />
      <ErrorText>{error}</ErrorText>
      <Button
        label={busy ? 'Creating…' : 'Create room'}
        icon={(color) => <Plus size={20} color={color} />}
        onPress={create}
        loading={busy}
        style={styles.cardButton}
      />
    </Card>
  );
}

function JoinCard() {
  const router = useRouter();
  const [text, setText] = useState('');
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const change = (value: string) => {
    setError(null);
    const code = readCode(value);
    const isLink = value.includes('/') || value.includes('#');
    setText(
      code || !isLink
        ? formatCode(code ?? normalizeCode(value).slice(0, CODE_LENGTH))
        : value,
    );
  };

  const join = async () => {
    const code = readCode(text);
    if (!code) {
      setError(
        `Room codes have ${CODE_LENGTH} letters and numbers, like K7PM2-QX4RT.`,
      );
      return;
    }
    setBusy(true);
    setError(null);
    try {
      const room = await joinRoom(code);
      setText('');
      router.push(`/chat/${room.id}`);
    } catch (e) {
      setError(
        e instanceof ApiError && e.status === 404
          ? 'No room with that code. It may have self-destructed, or the code has a typo.'
          : errorMessage(e),
      );
    } finally {
      setBusy(false);
    }
  };

  return (
    <Card title="Join a room" body="Type the code or paste an invite link.">
      <TextInput
        style={[styles.input, styles.codeInput]}
        value={text}
        onChangeText={change}
        placeholder="XXXXX-XXXXX"
        placeholderTextColor={colors.textFaint}
        accessibilityLabel="Room code or invite link"
        autoCapitalize="characters"
        autoCorrect={false}
        autoComplete="off"
        returnKeyType="go"
        onSubmitEditing={join}
      />
      <ErrorText>{error}</ErrorText>
      <Button
        label={busy ? 'Joining…' : 'Join room'}
        icon={(color) => <LogIn size={19} color={color} />}
        onPress={join}
        loading={busy}
        disabled={!text}
        secondary
        style={styles.cardButton}
      />
    </Card>
  );
}

function DmLinkCard() {
  const router = useRouter();
  const [name, setName] = useState('');
  const [hours, setHours] = useState(24);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [link, setLink] = useState<SavedLink | null>(null);
  const [copied, setCopied] = useState(false);

  useEffect(() => {
    if (!copied) return;
    const timeout = setTimeout(() => setCopied(false), 2000);
    return () => clearTimeout(timeout);
  }, [copied]);

  const create = async () => {
    setBusy(true);
    setError(null);
    try {
      setLink(await createLink(name.trim(), hours));
    } catch (e) {
      setError(errorMessage(e));
    } finally {
      setBusy(false);
    }
  };

  if (link) {
    const url = dmUrl(link.code);
    return (
      <Card
        title="Your link is ready"
        body="Post it anywhere. Each person who opens it gets a private chat with you."
      >
        <Text style={styles.link} numberOfLines={1} selectable>
          {url}
        </Text>
        <Button
          label={copied ? 'Copied' : 'Copy link'}
          icon={(color) =>
            copied ? (
              <Check size={19} color={color} />
            ) : (
              <Copy size={18} color={color} />
            )
          }
          onPress={async () => {
            await Clipboard.setStringAsync(url);
            setCopied(true);
          }}
          style={styles.cardButton}
        />
        <View style={styles.pair}>
          <Button
            label="Open inbox"
            onPress={() => router.push('/inbox')}
            secondary
            style={styles.flex}
          />
          <Button
            label="New link"
            onPress={() => {
              setLink(null);
              setName('');
            }}
            secondary
            style={styles.flex}
          />
        </View>
      </Card>
    );
  }

  return (
    <Card
      title="Get anonymous messages"
      body="Share a link, and people can write to you without saying who they are."
    >
      <TextInput
        style={[styles.input, styles.nameInput]}
        value={name}
        onChangeText={setName}
        placeholder="Name to show (optional)"
        placeholderTextColor={colors.textFaint}
        accessibilityLabel="Name to show, optional"
        maxLength={50}
      />
      <HoursPicker label="Link works for" value={hours} onChange={setHours} />
      <ErrorText>{error}</ErrorText>
      <Button
        label={busy ? 'Creating…' : 'Create link'}
        icon={(color) => <Link size={18} color={color} />}
        onPress={create}
        loading={busy}
        secondary
        style={styles.cardButton}
      />
    </Card>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: colors.bg },
  flex: { flex: 1 },
  scroll: { flexGrow: 1, alignItems: 'center', padding: 18, paddingBottom: 48 },
  content: { width: '100%', maxWidth: 480 },
  nav: { flexDirection: 'row', justifyContent: 'flex-end', gap: 4 },
  navLink: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 7,
    height: 44,
    paddingHorizontal: 12,
  },
  navText: { color: colors.textMuted, fontSize: 15, fontWeight: '600' },
  header: { alignItems: 'center', marginTop: 10, marginBottom: 26 },
  logo: { width: 76, height: 76, marginBottom: 12 },
  tagline: {
    color: colors.textMuted,
    fontSize: 16,
    lineHeight: 23,
    textAlign: 'center',
    maxWidth: 320,
  },
  card: {
    backgroundColor: colors.surface,
    borderRadius: 20,
    padding: 18,
    marginBottom: 14,
  },
  cardTitle: { color: colors.text, fontSize: 19, fontWeight: '700' },
  cardBody: {
    color: colors.textMuted,
    fontSize: 14,
    lineHeight: 20,
    marginTop: 3,
    marginBottom: 16,
  },
  cardButton: { marginTop: 14 },
  input: {
    height: 50,
    borderRadius: 14,
    borderWidth: 1.5,
    borderColor: colors.border,
    backgroundColor: colors.bg,
    color: colors.text,
    fontSize: 16,
    paddingHorizontal: 14,
  },
  codeInput: {
    fontSize: 20,
    fontWeight: '600',
    letterSpacing: 2,
    textAlign: 'center',
  },
  nameInput: { marginBottom: 16 },
  error: { color: colors.danger, fontSize: 14, lineHeight: 20, marginTop: 10 },
  link: {
    color: '#8fe0a1',
    fontSize: 15,
    backgroundColor: colors.bg,
    borderRadius: 12,
    padding: 14,
    overflow: 'hidden',
  },
  pair: { flexDirection: 'row', gap: 10, marginTop: 10 },
});
