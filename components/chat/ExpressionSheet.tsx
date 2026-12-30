import { useEffect, useState } from 'react';
import {
  Pressable,
  StyleSheet,
  Text,
  useWindowDimensions,
  View,
} from 'react-native';
import { BottomSheet } from '@/components/ui/BottomSheet';
import { colors } from '@/lib/theme';
import { EmojiGrid } from './EmojiGrid';
import { StickerLibrary } from './StickerLibrary';

export type ExpressionTab = 'emoji' | 'stickers';

const TABS: { id: ExpressionTab; label: string }[] = [
  { id: 'emoji', label: 'Emoji' },
  { id: 'stickers', label: 'Stickers & GIFs' },
];

interface ExpressionSheetProps {
  visible: boolean;
  initialTab: ExpressionTab;
  onClose: () => void;
  onEmoji: (emoji: string) => void;
  onSticker: (uri: string) => void;
}

export function ExpressionSheet({
  visible,
  initialTab,
  onClose,
  onEmoji,
  onSticker,
}: ExpressionSheetProps) {
  const { height } = useWindowDimensions();
  const [tab, setTab] = useState<ExpressionTab>(initialTab);

  useEffect(() => {
    if (visible) setTab(initialTab);
  }, [visible, initialTab]);

  return (
    <BottomSheet
      visible={visible}
      onClose={onClose}
      height={Math.min(560, height * 0.62)}
      accessibilityLabel="Emoji and stickers"
    >
      <View style={styles.tabs}>
        {TABS.map(({ id, label }) => (
          <Pressable
            key={id}
            style={[styles.tab, tab === id && styles.tabActive]}
            onPress={() => setTab(id)}
            accessibilityRole="tab"
            accessibilityState={{ selected: tab === id }}
          >
            <Text style={[styles.tabText, tab === id && styles.tabTextActive]}>
              {label}
            </Text>
          </Pressable>
        ))}
      </View>
      {tab === 'emoji' ? (
        <EmojiGrid onSelect={onEmoji} />
      ) : (
        <StickerLibrary
          onSelect={(sticker) => {
            onClose();
            onSticker(sticker.uri);
          }}
        />
      )}
    </BottomSheet>
  );
}

const styles = StyleSheet.create({
  tabs: {
    flexDirection: 'row',
    marginHorizontal: 16,
    marginBottom: 10,
    padding: 3,
    borderRadius: 13,
    backgroundColor: colors.bg,
  },
  tab: {
    flex: 1,
    height: 36,
    borderRadius: 10,
    alignItems: 'center',
    justifyContent: 'center',
  },
  tabActive: { backgroundColor: colors.surfaceRaised },
  tabText: { color: colors.textMuted, fontSize: 14, fontWeight: '600' },
  tabTextActive: { color: colors.text },
});
