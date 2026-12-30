import { ReactNode } from 'react';
import { Platform, Pressable, StyleSheet, Text, View } from 'react-native';
import { Camera, Images, Sticker } from 'lucide-react-native';
import { BottomSheet } from '@/components/ui/BottomSheet';
import { colors } from '@/lib/theme';

interface AttachmentSheetProps {
  visible: boolean;
  onClose: () => void;
  onGallery: () => void;
  onCamera: () => void;
  onStickers: () => void;
}

export function AttachmentSheet({
  visible,
  onClose,
  onGallery,
  onCamera,
  onStickers,
}: AttachmentSheetProps) {
  return (
    <BottomSheet
      visible={visible}
      onClose={onClose}
      accessibilityLabel="Add to message"
    >
      <View style={styles.row}>
        <Tile
          icon={<Images size={26} color="#7cc4ff" />}
          label={Platform.OS === 'web' ? 'Photos' : 'Gallery'}
          onPress={onGallery}
        />
        {Platform.OS !== 'web' && (
          <Tile
            icon={<Camera size={26} color="#ff9fb0" />}
            label="Camera"
            onPress={onCamera}
          />
        )}
        <Tile
          icon={<Sticker size={26} color="#b5e07a" />}
          label="Stickers"
          onPress={onStickers}
        />
      </View>
    </BottomSheet>
  );
}

function Tile({
  icon,
  label,
  onPress,
}: {
  icon: ReactNode;
  label: string;
  onPress: () => void;
}) {
  return (
    <Pressable
      style={({ pressed }) => [styles.tile, pressed && styles.tilePressed]}
      onPress={onPress}
      accessibilityRole="button"
    >
      <View style={styles.tileIcon}>{icon}</View>
      <Text style={styles.tileLabel}>{label}</Text>
    </Pressable>
  );
}

const styles = StyleSheet.create({
  row: { flexDirection: 'row', paddingHorizontal: 12, paddingBottom: 12 },
  tile: { flex: 1, alignItems: 'center', gap: 8, paddingVertical: 6 },
  tilePressed: { transform: [{ scale: 0.95 }] },
  tileIcon: {
    width: 62,
    height: 62,
    borderRadius: 20,
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: colors.surfaceRaised,
  },
  tileLabel: { color: colors.text, fontSize: 14 },
});
