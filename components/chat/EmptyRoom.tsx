import { Image, Pressable, StyleSheet, Text, View } from 'react-native';
import { Link2, QrCode } from 'lucide-react-native';
import { formatCode } from '@/lib/crypto';
import { colors } from '@/lib/theme';

interface EmptyRoomProps {
  /** Omitted in DMs, which can't be joined by code. */
  roomCode?: string;
  onCopyLink: () => void;
  onShowQr: () => void;
}

export function EmptyRoom({ roomCode, onCopyLink, onShowQr }: EmptyRoomProps) {
  return (
    <View style={styles.container}>
      <Image
        source={require('@/assets/m.png')}
        style={styles.logo}
        resizeMode="contain"
      />
      <Text style={styles.title}>
        {roomCode ? 'The room is ready' : 'Say hello'}
      </Text>
      <Text style={styles.body}>
        {roomCode
          ? 'Invite people with the link or this code. Everything here disappears when the timer runs out.'
          : 'They won’t know who you are. Everything here disappears when the timer runs out.'}
      </Text>
      {roomCode && (
        <>
          <Text
            style={styles.code}
            selectable
            accessibilityLabel={`Room code ${roomCode.split('').join(' ')}`}
          >
            {formatCode(roomCode)}
          </Text>
          <View style={styles.buttons}>
            <Pressable
              style={[styles.button, styles.primary]}
              onPress={onCopyLink}
              accessibilityRole="button"
            >
              <Link2 size={19} color={colors.onPrimary} />
              <Text style={[styles.buttonText, styles.primaryText]}>
                Copy invite link
              </Text>
            </Pressable>
            <Pressable
              style={styles.button}
              onPress={onShowQr}
              accessibilityRole="button"
            >
              <QrCode size={18} color={colors.text} />
              <Text style={styles.buttonText}>QR code</Text>
            </Pressable>
          </View>
        </>
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    padding: 24,
  },
  logo: { width: 76, height: 76, marginBottom: 14 },
  title: { color: colors.text, fontSize: 22, fontWeight: '700' },
  body: {
    color: colors.textMuted,
    fontSize: 15,
    lineHeight: 22,
    textAlign: 'center',
    marginTop: 8,
    maxWidth: 320,
  },
  code: {
    color: colors.text,
    fontSize: 28,
    fontWeight: '700',
    letterSpacing: 3,
    marginTop: 24,
    marginLeft: 3,
  },
  buttons: { flexDirection: 'row', gap: 10, marginTop: 20 },
  button: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    height: 48,
    paddingHorizontal: 18,
    borderRadius: 24,
    backgroundColor: colors.surfaceRaised,
  },
  primary: { backgroundColor: colors.primary },
  buttonText: { color: colors.text, fontSize: 15, fontWeight: '600' },
  primaryText: { color: colors.onPrimary },
});
