import { useEffect, useState } from 'react';
import { Pressable, Share, StyleSheet, Text, View } from 'react-native';
import * as Clipboard from 'expo-clipboard';
import { Check, Copy, Share2 } from 'lucide-react-native';
import QRCode from 'react-native-qrcode-svg';
import { BottomSheet } from '@/components/ui/BottomSheet';
import { formatCode } from '@/lib/crypto';
import { colors } from '@/lib/theme';

interface QRCodeModalProps {
  visible: boolean;
  onClose: () => void;
  roomCode: string;
  joinUrl: string;
}

export function QRCodeModal({
  visible,
  onClose,
  roomCode,
  joinUrl,
}: QRCodeModalProps) {
  const [copied, setCopied] = useState(false);

  useEffect(() => {
    if (!copied) return;
    const timeout = setTimeout(() => setCopied(false), 2000);
    return () => clearTimeout(timeout);
  }, [copied]);

  const copy = async () => {
    await Clipboard.setStringAsync(joinUrl);
    setCopied(true);
  };

  const share = async () => {
    try {
      await Share.share({ message: `Join my anonymous chat: ${joinUrl}` });
    } catch (error) {
      // Browsers without a share menu; closing the menu also lands here and needs nothing.
      if ((error as Error)?.name !== 'AbortError') await copy();
    }
  };

  return (
    <BottomSheet
      visible={visible}
      onClose={onClose}
      accessibilityLabel="Invite people"
    >
      <View style={styles.content}>
        <Text style={styles.title}>Invite people</Text>
        <Text style={styles.subtitle}>
          Scan to join, or type the code in Manonym.
        </Text>
        <View style={styles.qr}>
          <QRCode
            value={joinUrl}
            size={190}
            color="#101410"
            backgroundColor="#ffffff"
          />
        </View>
        <Text style={styles.code} selectable>
          {formatCode(roomCode)}
        </Text>
        <Text style={styles.note}>
          Anyone with this code can read the room, so share it only with people
          you trust.
        </Text>
        <View style={styles.actions}>
          <Pressable
            style={[styles.button, styles.primary]}
            onPress={copy}
            accessibilityRole="button"
          >
            {copied ? (
              <Check size={18} color={colors.onPrimary} />
            ) : (
              <Copy size={18} color={colors.onPrimary} />
            )}
            <Text style={[styles.buttonText, styles.primaryText]}>
              {copied ? 'Copied' : 'Copy link'}
            </Text>
          </Pressable>
          <Pressable
            style={styles.button}
            onPress={share}
            accessibilityRole="button"
          >
            <Share2 size={18} color={colors.text} />
            <Text style={styles.buttonText}>Share</Text>
          </Pressable>
        </View>
      </View>
    </BottomSheet>
  );
}

const styles = StyleSheet.create({
  content: { alignItems: 'center', paddingHorizontal: 20, paddingBottom: 12 },
  title: { color: colors.text, fontSize: 19, fontWeight: '700' },
  subtitle: {
    color: colors.textMuted,
    fontSize: 14,
    marginTop: 4,
    marginBottom: 18,
  },
  qr: { backgroundColor: '#fff', borderRadius: 16, padding: 16 },
  code: {
    color: colors.text,
    fontSize: 26,
    fontWeight: '700',
    letterSpacing: 3,
    marginTop: 18,
  },
  note: {
    color: colors.textMuted,
    fontSize: 13,
    lineHeight: 18,
    textAlign: 'center',
    marginTop: 8,
    maxWidth: 300,
  },
  actions: {
    flexDirection: 'row',
    justifyContent: 'center',
    alignSelf: 'stretch',
    gap: 10,
    marginTop: 20,
  },
  button: {
    flex: 1,
    maxWidth: 180,
    height: 48,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 8,
    borderRadius: 24,
    backgroundColor: colors.surfaceRaised,
  },
  primary: { backgroundColor: colors.primary },
  buttonText: { color: colors.text, fontSize: 15, fontWeight: '600' },
  primaryText: { color: colors.onPrimary },
});
