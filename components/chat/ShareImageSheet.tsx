import { useEffect, useRef, useState } from 'react';
import {
  ActivityIndicator,
  Image,
  Platform,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  View,
} from 'react-native';
import { LinearGradient } from 'expo-linear-gradient';
import { Share2 } from 'lucide-react-native';
import { shareView } from '@/lib/captureView';
import { BottomSheet } from '@/components/ui/BottomSheet';
import { ChatIdentity } from '@/lib/chatIdentity';
import { Message } from '@/types/chat';
import { colors } from '@/lib/theme';
import { MessageBubble } from './MessageBubble';
import { Watermark } from './Watermark';

const BACKGROUNDS: {
  id: string;
  label: string;
  colors: [string, string];
  dark: boolean;
}[] = [
  { id: 'night', label: 'Night', colors: ['#0c0f0c', '#1a221b'], dark: true },
  { id: 'forest', label: 'Forest', colors: ['#0f3d20', '#3f9a50'], dark: true },
  { id: 'dusk', label: 'Dusk', colors: ['#2a2350', '#b0567c'], dark: true },
  { id: 'paper', label: 'Paper', colors: ['#f4f1e8', '#dfe8dc'], dark: false },
];

interface ShareImageSheetProps {
  /** Messages to export, oldest first. Null while closed. */
  messages: Message[] | null;
  senderId: string;
  identities: Map<string, ChatIdentity>;
  onClose: () => void;
}

/** Shows the picture exactly as it will be shared, then hands it to the share sheet. */
export function ShareImageSheet({
  messages,
  senderId,
  identities,
  onClose,
}: ShareImageSheetProps) {
  const [shown, setShown] = useState<Message[] | null>(messages);
  const [background, setBackground] = useState(BACKGROUNDS[0]);
  const [waitingFor, setWaitingFor] = useState<string[]>([]);
  const [cardHeight, setCardHeight] = useState(0);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const cardRef = useRef<View>(null);

  useEffect(() => {
    if (!messages) return;
    setShown(messages);
    setError(null);
    setWaitingFor(messages.filter((m) => m.media).map((m) => m.id));
  }, [messages]);

  if (!shown) return null;
  const mediaReady = waitingFor.length === 0;

  const share = async () => {
    setBusy(true);
    setError(null);
    try {
      await shareView(cardRef);
      onClose();
    } catch (e) {
      console.error('Share error:', e);
      setError('Couldn’t create the image. Please try again.');
    } finally {
      setBusy(false);
    }
  };

  return (
    <BottomSheet
      visible={!!messages}
      onClose={onClose}
      accessibilityLabel="Export as image"
    >
      <Text style={styles.title}>Export as image</Text>
      <ScrollView
        style={styles.previewScroll}
        contentContainerStyle={styles.previewContent}
      >
        <View
          ref={cardRef}
          collapsable={false}
          style={styles.card}
          onLayout={(e) => setCardHeight(e.nativeEvent.layout.height)}
        >
          <LinearGradient
            colors={background.colors}
            start={{ x: 0, y: 0 }}
            end={{ x: 1, y: 1 }}
            style={styles.gradient}
          >
            {shown.map((message, i) => {
              const isOwn = message.senderId === senderId;
              const startsRun = shown[i - 1]?.senderId !== message.senderId;
              return (
                <View
                  key={message.id}
                  style={[styles.line, startsRun && i > 0 && styles.lineGap]}
                >
                  <MessageBubble
                    message={{ ...message, reactions: [] }}
                    isOwn={isOwn}
                    sender={
                      shown.length > 1 && startsRun && !isOwn
                        ? identities.get(message.senderId)
                        : undefined
                    }
                    isLast={shown[i + 1]?.senderId !== message.senderId}
                    maxMediaWidth={220}
                    full
                    onMediaLoaded={() =>
                      setWaitingFor((ids) =>
                        ids.filter((id) => id !== message.id),
                      )
                    }
                  />
                </View>
              );
            })}
            <View style={styles.brand}>
              <Image
                source={require('@/assets/m.png')}
                style={[
                  styles.brandLogo,
                  !background.dark && styles.brandLogoLight,
                ]}
              />
              <Text
                style={[
                  styles.brandText,
                  !background.dark && styles.brandTextLight,
                ]}
              >
                manonym.buzz
              </Text>
            </View>
          </LinearGradient>
          <Watermark height={cardHeight} />
        </View>
      </ScrollView>

      <View style={styles.swatches}>
        {BACKGROUNDS.map((option) => (
          <Pressable
            key={option.id}
            style={[
              styles.swatchRing,
              background.id === option.id && styles.swatchRingActive,
            ]}
            onPress={() => setBackground(option)}
            accessibilityRole="radio"
            accessibilityState={{ checked: background.id === option.id }}
            accessibilityLabel={`${option.label} background`}
          >
            <LinearGradient colors={option.colors} style={styles.swatch} />
          </Pressable>
        ))}
      </View>

      {error && <Text style={styles.error}>{error}</Text>}

      <Pressable
        style={[styles.button, (!mediaReady || busy) && styles.buttonDisabled]}
        onPress={share}
        disabled={!mediaReady || busy}
        accessibilityRole="button"
      >
        {busy || !mediaReady ? (
          <ActivityIndicator color={colors.onPrimary} />
        ) : (
          <>
            <Share2 size={19} color={colors.onPrimary} />
            <Text style={styles.buttonText}>
              {Platform.OS === 'web' ? 'Download image' : 'Share image'}
            </Text>
          </>
        )}
      </Pressable>
    </BottomSheet>
  );
}

const styles = StyleSheet.create({
  title: {
    color: colors.text,
    fontSize: 17,
    fontWeight: '700',
    textAlign: 'center',
    marginBottom: 14,
  },
  previewScroll: { maxHeight: 380, flexGrow: 0 },
  previewContent: { alignItems: 'center', paddingHorizontal: 16 },
  card: { width: 320, maxWidth: '100%' },
  gradient: { paddingHorizontal: 18, paddingTop: 30, paddingBottom: 16 },
  line: { marginVertical: 1.5 },
  lineGap: { marginTop: 9 },
  brand: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 6,
    marginTop: 24,
  },
  brandLogo: { width: 18, height: 18 },
  brandLogoLight: { tintColor: '#27402c' },
  brandText: {
    color: 'rgba(255, 255, 255, 0.8)',
    fontSize: 12,
    fontWeight: '600',
  },
  brandTextLight: { color: '#27402c' },
  swatches: {
    flexDirection: 'row',
    justifyContent: 'center',
    gap: 10,
    marginTop: 16,
  },
  swatchRing: {
    padding: 3,
    borderRadius: 22,
    borderWidth: 2,
    borderColor: 'transparent',
  },
  swatchRingActive: { borderColor: colors.primary },
  swatch: {
    width: 34,
    height: 34,
    borderRadius: 17,
    borderWidth: 1,
    borderColor: 'rgba(255,255,255,0.15)',
  },
  error: {
    color: colors.danger,
    textAlign: 'center',
    fontSize: 14,
    marginTop: 12,
  },
  button: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 10,
    height: 50,
    marginHorizontal: 16,
    marginTop: 16,
    marginBottom: 4,
    borderRadius: 25,
    backgroundColor: colors.primary,
  },
  buttonDisabled: { opacity: 0.6 },
  buttonText: { color: colors.onPrimary, fontSize: 16, fontWeight: '700' },
});
