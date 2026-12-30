import { useCallback, useEffect, useState } from 'react';
import {
  ActivityIndicator,
  FlatList,
  Image,
  Pressable,
  StyleSheet,
  Text,
  View,
} from 'react-native';
import { FolderOpen, Plus, X } from 'lucide-react-native';
import {
  addStickersFromPhotos,
  canUseWhatsApp,
  connectWhatsApp,
  getMyStickers,
  getWhatsAppStickers,
  removeSticker,
  StickerItem,
} from '@/lib/stickers';
import { colors } from '@/lib/theme';

const COLUMNS = 4;

interface StickerLibraryProps {
  onSelect: (sticker: StickerItem) => void;
}

/** Stickers from the person's own photos and, on Android, from WhatsApp. */
export function StickerLibrary({ onSelect }: StickerLibraryProps) {
  const [source, setSource] = useState<'mine' | 'whatsapp'>('mine');
  const [mine, setMine] = useState<StickerItem[] | null>(null);
  const [whatsApp, setWhatsApp] = useState<StickerItem[] | null>(null);
  const [editing, setEditing] = useState(false);
  const [busy, setBusy] = useState(false);
  const [message, setMessage] = useState<string | null>(null);

  const reload = useCallback(async () => setMine(await getMyStickers()), []);

  useEffect(() => {
    reload();
    getWhatsAppStickers().then(setWhatsApp);
  }, [reload]);

  const run = async (action: () => Promise<void>, problem: string) => {
    setBusy(true);
    setMessage(null);
    try {
      await action();
    } catch (error) {
      console.warn('Sticker error:', error);
      setMessage(problem);
    } finally {
      setBusy(false);
    }
  };

  const add = () =>
    run(async () => {
      if (await addStickersFromPhotos()) await reload();
    }, 'Couldn’t add that picture. Try another one.');

  const connect = () =>
    run(async () => {
      const found = await connectWhatsApp();
      if (!found) return;
      if (found.length === 0) {
        setMessage(
          'No stickers in that folder. Choose the one called “WhatsApp Stickers”.',
        );
        return;
      }
      setWhatsApp(found);
    }, 'Android didn’t allow that folder. You can still add stickers from your photos.');

  const isMine = source === 'mine';
  const stickers = isMine ? mine : whatsApp;

  return (
    <View style={styles.container}>
      <View style={styles.bar}>
        {canUseWhatsApp && (
          <>
            <Chip
              label="Mine"
              selected={isMine}
              onPress={() => setSource('mine')}
            />
            <Chip
              label="WhatsApp"
              selected={!isMine}
              onPress={() => setSource('whatsapp')}
            />
          </>
        )}
        <View style={styles.flex} />
        {isMine && !!mine?.length && (
          <Chip
            label={editing ? 'Done' : 'Edit'}
            selected={editing}
            onPress={() => setEditing((v) => !v)}
          />
        )}
        {isMine && (
          <Pressable
            style={styles.add}
            onPress={add}
            disabled={busy}
            accessibilityRole="button"
          >
            <Plus size={17} color={colors.onPrimary} />
            <Text style={styles.addText}>Add</Text>
          </Pressable>
        )}
      </View>

      {message && (
        <Text style={styles.message} accessibilityRole="alert">
          {message}
        </Text>
      )}
      {busy && <ActivityIndicator color={colors.primary} style={styles.busy} />}

      {!busy && isMine && mine?.length === 0 && (
        <View style={styles.empty}>
          <Text style={styles.emptyTitle}>Make your own stickers</Text>
          <Text style={styles.emptyText}>
            Tap Add and pick pictures or GIFs. You can also hold a sticker
            someone sends you to keep it.
          </Text>
        </View>
      )}
      {!busy && !isMine && whatsApp === null && (
        <View style={styles.empty}>
          <Text style={styles.emptyTitle}>Use your WhatsApp stickers</Text>
          <Text style={styles.emptyText}>
            Android will show your WhatsApp Stickers folder. Tap “Use this
            folder” to allow it. Nothing is uploaded until you send a sticker.
          </Text>
          <Pressable
            style={[styles.add, styles.connect]}
            onPress={connect}
            accessibilityRole="button"
          >
            <FolderOpen size={17} color={colors.onPrimary} />
            <Text style={styles.addText}>Choose folder</Text>
          </Pressable>
        </View>
      )}

      {!!stickers?.length && (
        <FlatList
          key={source}
          data={stickers}
          numColumns={COLUMNS}
          keyExtractor={(item) => item.id}
          initialNumToRender={20}
          windowSize={5}
          contentContainerStyle={styles.grid}
          renderItem={({ item }) => (
            <View style={styles.cell}>
              <Pressable
                style={({ pressed }) => [
                  styles.sticker,
                  pressed && styles.pressed,
                ]}
                onPress={() => !editing && onSelect(item)}
                accessibilityRole="imagebutton"
                accessibilityLabel="Send sticker"
              >
                <Image
                  source={{ uri: item.uri }}
                  style={styles.image}
                  resizeMode="contain"
                />
              </Pressable>
              {editing && isMine && (
                <Pressable
                  style={styles.remove}
                  onPress={() => removeSticker(item).then(reload)}
                  hitSlop={8}
                  accessibilityRole="button"
                  accessibilityLabel="Remove sticker"
                >
                  <X size={14} color="#fff" />
                </Pressable>
              )}
            </View>
          )}
        />
      )}
    </View>
  );
}

function Chip({
  label,
  selected,
  onPress,
}: {
  label: string;
  selected: boolean;
  onPress: () => void;
}) {
  return (
    <Pressable
      style={[styles.chip, selected && styles.chipSelected]}
      onPress={onPress}
      accessibilityRole="button"
      accessibilityState={{ selected }}
    >
      <Text style={[styles.chipText, selected && styles.chipTextSelected]}>
        {label}
      </Text>
    </Pressable>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1 },
  flex: { flex: 1 },
  bar: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    paddingHorizontal: 16,
    marginBottom: 8,
  },
  chip: {
    height: 36,
    paddingHorizontal: 14,
    borderRadius: 18,
    justifyContent: 'center',
    backgroundColor: colors.surfaceRaised,
  },
  chipSelected: { backgroundColor: colors.primarySoft },
  chipText: { color: colors.textMuted, fontSize: 14, fontWeight: '600' },
  chipTextSelected: { color: colors.text },
  add: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    height: 36,
    paddingHorizontal: 14,
    borderRadius: 18,
    backgroundColor: colors.primary,
  },
  addText: { color: colors.onPrimary, fontSize: 14, fontWeight: '700' },
  connect: {
    height: 44,
    borderRadius: 22,
    paddingHorizontal: 20,
    marginTop: 18,
  },
  message: {
    color: colors.warning,
    fontSize: 14,
    lineHeight: 20,
    textAlign: 'center',
    paddingHorizontal: 24,
    marginVertical: 8,
  },
  busy: { marginTop: 30 },
  empty: { alignItems: 'center', paddingHorizontal: 28, paddingTop: 30 },
  emptyTitle: { color: colors.text, fontSize: 17, fontWeight: '700' },
  emptyText: {
    color: colors.textMuted,
    fontSize: 14,
    lineHeight: 20,
    textAlign: 'center',
    marginTop: 6,
    maxWidth: 320,
  },
  grid: { paddingHorizontal: 12, paddingBottom: 12 },
  cell: { width: `${100 / COLUMNS}%`, aspectRatio: 1, padding: 5 },
  sticker: { flex: 1 },
  pressed: { transform: [{ scale: 0.92 }] },
  image: { width: '100%', height: '100%' },
  remove: {
    position: 'absolute',
    top: 2,
    right: 2,
    width: 24,
    height: 24,
    borderRadius: 12,
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: '#b3372f',
  },
});
