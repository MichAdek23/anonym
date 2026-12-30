import { useEffect, useRef, useState } from 'react';
import { Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';
import { EMOJI_GROUPS, getRecentEmojis, rememberEmoji } from '@/lib/emoji';
import { colors } from '@/lib/theme';

interface EmojiGridProps {
  onSelect: (emoji: string) => void;
  /** Emoji already chosen, shown as selected. */
  selected?: string[];
}

export function EmojiGrid({ onSelect, selected = [] }: EmojiGridProps) {
  const [recent, setRecent] = useState<string[]>([]);
  const [group, setGroup] = useState(EMOJI_GROUPS[0].id);
  const scrollRef = useRef<ScrollView>(null);

  useEffect(() => {
    getRecentEmojis().then(setRecent);
  }, []);

  const pick = (emoji: string) => {
    rememberEmoji(emoji);
    onSelect(emoji);
  };

  const renderEmojis = (emojis: string[]) => (
    <View style={styles.grid}>
      {emojis.map((emoji) => (
        <Pressable
          key={emoji}
          style={({ pressed }) => [
            styles.cell,
            selected.includes(emoji) && styles.cellSelected,
            pressed && styles.cellPressed,
          ]}
          onPress={() => pick(emoji)}
          accessibilityRole="button"
          accessibilityLabel={emoji}
        >
          <Text style={styles.emoji} allowFontScaling={false}>
            {emoji}
          </Text>
        </Pressable>
      ))}
    </View>
  );

  return (
    <View style={styles.container}>
      <View style={styles.tabs}>
        {EMOJI_GROUPS.map((g) => (
          <Pressable
            key={g.id}
            style={[styles.tab, group === g.id && styles.tabActive]}
            onPress={() => {
              setGroup(g.id);
              scrollRef.current?.scrollTo({ y: 0, animated: false });
            }}
            accessibilityRole="tab"
            accessibilityState={{ selected: group === g.id }}
            accessibilityLabel={g.label}
          >
            <Text style={styles.tabEmoji} allowFontScaling={false}>
              {g.icon}
            </Text>
          </Pressable>
        ))}
      </View>
      <ScrollView
        ref={scrollRef}
        style={styles.scroll}
        contentContainerStyle={styles.scrollContent}
        keyboardShouldPersistTaps="handled"
      >
        {recent.length > 0 && group === EMOJI_GROUPS[0].id && (
          <>
            <Text style={styles.heading}>Recent</Text>
            {renderEmojis(recent)}
          </>
        )}
        <Text style={styles.heading}>
          {EMOJI_GROUPS.find((g) => g.id === group)!.label}
        </Text>
        {renderEmojis(EMOJI_GROUPS.find((g) => g.id === group)!.emojis)}
      </ScrollView>
    </View>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1 },
  tabs: { flexDirection: 'row', paddingHorizontal: 12, gap: 4 },
  tab: {
    flex: 1,
    height: 42,
    borderRadius: 12,
    alignItems: 'center',
    justifyContent: 'center',
    opacity: 0.6,
  },
  tabActive: { backgroundColor: colors.primarySoft, opacity: 1 },
  tabEmoji: { fontSize: 20 },
  scroll: { flex: 1 },
  scrollContent: { paddingHorizontal: 12, paddingBottom: 16 },
  heading: {
    color: colors.textMuted,
    fontSize: 13,
    fontWeight: '600',
    marginTop: 14,
    marginBottom: 4,
    marginLeft: 6,
  },
  grid: { flexDirection: 'row', flexWrap: 'wrap' },
  cell: {
    width: '12.5%',
    height: 46,
    alignItems: 'center',
    justifyContent: 'center',
    borderRadius: 12,
  },
  cellSelected: { backgroundColor: colors.primarySoft },
  cellPressed: { backgroundColor: colors.surfaceRaised },
  emoji: { fontSize: 28, includeFontPadding: false },
});
