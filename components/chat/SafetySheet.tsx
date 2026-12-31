import { useEffect, useState } from 'react';
import { Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';
import { BottomSheet } from '@/components/ui/BottomSheet';
import { Button } from '@/components/ui/Button';
import { errorMessage } from '@/lib/api';
import { report, REPORT_REASONS, ReportReason } from '@/lib/safety';
import { colors } from '@/lib/theme';
import { Message, SavedRoom } from '@/types/chat';
import { describeMessage } from './MessageBubble';

export interface SafetyRequest {
  type: 'block' | 'report';
  message: Message;
  /** How the person appears in this room. */
  name: string;
}

interface SafetySheetProps {
  room: SavedRoom;
  request: SafetyRequest | null;
  onClose: () => void;
  onBlock: (message: Message) => void;
  onReported: () => void;
}

export function SafetySheet({
  room,
  request,
  onClose,
  onBlock,
  onReported,
}: SafetySheetProps) {
  // Keeps the content on screen while the sheet animates out.
  const [shown, setShown] = useState(request);
  const [reason, setReason] = useState<ReportReason | null>(null);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    if (!request) return;
    setShown(request);
    setReason(null);
    setError(null);
  }, [request]);

  if (!shown) return null;
  const { message, name, type } = shown;
  const isGroup = room.kind === 'group';

  const block = () => {
    onClose();
    onBlock(message);
  };

  const send = async (alsoBlock: boolean) => {
    if (!reason) return;
    setBusy(true);
    setError(null);
    try {
      await report(room, message, reason);
      onClose();
      onReported();
      if (alsoBlock) onBlock(message);
    } catch (e) {
      setError(errorMessage(e));
    } finally {
      setBusy(false);
    }
  };

  return (
    <BottomSheet
      visible={!!request}
      onClose={onClose}
      accessibilityLabel={type === 'block' ? 'Block' : 'Report message'}
    >
      <ScrollView contentContainerStyle={styles.content}>
        {type === 'block' ? (
          <>
            <Text style={styles.title}>Block {name}?</Text>
            <Text style={styles.body}>
              {isGroup
                ? 'You won’t see anything they write or react with in this room. They won’t be told, and you can undo it.'
                : 'This chat disappears from your device and you can’t bring it back. They won’t be told.'}
            </Text>
            <Button label="Block" onPress={block} style={styles.first} />
            <Button label="Cancel" onPress={onClose} secondary />
          </>
        ) : (
          <>
            <Text style={styles.title}>Report this message</Text>
            <Text style={styles.quote} numberOfLines={4}>
              {describeMessage(message)}
            </Text>
            <View accessibilityRole="radiogroup" accessibilityLabel="Reason">
              {REPORT_REASONS.map(({ id, label }) => (
                <Pressable
                  key={id}
                  style={styles.reason}
                  onPress={() => setReason(id)}
                  accessibilityRole="radio"
                  accessibilityState={{ checked: reason === id }}
                >
                  <View
                    style={[styles.radio, reason === id && styles.radioOn]}
                  />
                  <Text style={styles.reasonText}>{label}</Text>
                </Pressable>
              ))}
            </View>
            <Text style={styles.body}>
              We get {message.media ? 'its text' : 'this message'}, your reason
              and the room’s ID, so we can remove the room. Nothing says who
              reported it or who wrote it.
              {message.media
                ? ' The picture, video or voice note itself isn’t sent.'
                : ''}
            </Text>
            {error && (
              <Text style={styles.error} accessibilityRole="alert">
                {error}
              </Text>
            )}
            <Button
              label="Report and block"
              onPress={() => send(true)}
              disabled={!reason}
              loading={busy}
              style={styles.first}
            />
            <Button
              label="Report only"
              onPress={() => send(false)}
              disabled={!reason || busy}
              secondary
            />
          </>
        )}
      </ScrollView>
    </BottomSheet>
  );
}

const styles = StyleSheet.create({
  content: { paddingHorizontal: 22, paddingBottom: 12, gap: 10 },
  title: { color: colors.text, fontSize: 20, fontWeight: '700' },
  body: { color: colors.textMuted, fontSize: 14, lineHeight: 20 },
  quote: {
    color: colors.textMuted,
    fontSize: 14,
    lineHeight: 20,
    padding: 12,
    borderRadius: 12,
    backgroundColor: colors.bg,
  },
  reason: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 14,
    minHeight: 44,
  },
  radio: {
    width: 22,
    height: 22,
    borderRadius: 11,
    borderWidth: 2,
    borderColor: colors.textMuted,
  },
  radioOn: { borderWidth: 7, borderColor: colors.primary },
  reasonText: { flex: 1, color: colors.text, fontSize: 16 },
  error: { color: colors.danger, fontSize: 14 },
  first: { marginTop: 6 },
});
