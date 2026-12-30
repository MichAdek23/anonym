import { useEffect, useState } from 'react';
import {
  Image,
  Modal,
  Platform,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  View,
} from 'react-native';
import { ResizeMode, Video } from 'expo-av';
import { Crop, Play, SendHorizontal, Trash2, X } from 'lucide-react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { MediaSelection } from '@/lib/media';
import { videoStyle } from '@/components/ui/videoStyle';
import { KeyboardView } from '@/components/ui/Keyboard';
import { colors } from '@/lib/theme';
import { ImageCropEditor } from './ImageCropEditor';

interface MediaEditorProps {
  /** Items to review. The editor is open while this is non-empty. */
  items: MediaSelection[];
  onClose: () => void;
  onSend: (items: MediaSelection[], caption: string) => void;
}

/** Last look before sending: swipe through the selection, crop, remove, add a caption. */
export function MediaEditor({ items, onClose, onSend }: MediaEditorProps) {
  const insets = useSafeAreaInsets();
  const [drafts, setDrafts] = useState<MediaSelection[]>(items);
  const [index, setIndex] = useState(0);
  const [caption, setCaption] = useState('');
  const [cropping, setCropping] = useState(false);

  useEffect(() => {
    if (items.length === 0) return;
    setDrafts(items);
    setIndex(0);
    setCaption('');
    setCropping(false);
  }, [items]);

  const current = drafts[Math.min(index, drafts.length - 1)];
  if (!current) return null;

  const removeCurrent = () => {
    if (drafts.length === 1) {
      onClose();
      return;
    }
    setDrafts((prev) => prev.filter((_, i) => i !== index));
    setIndex((i) => Math.min(i, drafts.length - 2));
  };

  return (
    <Modal
      visible={items.length > 0}
      animationType="slide"
      onRequestClose={cropping ? () => setCropping(false) : onClose}
    >
      {cropping ? (
        <ImageCropEditor
          imageUri={current.uri}
          onCancel={() => setCropping(false)}
          onDone={(uri) => {
            setDrafts((prev) =>
              prev.map((d, i) => (i === index ? { ...d, uri } : d)),
            );
            setCropping(false);
          }}
        />
      ) : (
        <KeyboardView
          style={[styles.container, { paddingTop: Math.max(insets.top, 12) }]}
        >
          <View style={styles.header}>
            <Pressable
              style={styles.iconButton}
              onPress={onClose}
              accessibilityRole="button"
              accessibilityLabel="Cancel"
            >
              <X size={24} color="#fff" />
            </Pressable>
            {drafts.length > 1 && (
              <Text style={styles.counter}>
                {index + 1} of {drafts.length}
              </Text>
            )}
            <View style={styles.tools}>
              {current.type === 'image' && (
                <Pressable
                  style={styles.iconButton}
                  onPress={() => setCropping(true)}
                  accessibilityRole="button"
                  accessibilityLabel="Crop and rotate"
                >
                  <Crop size={21} color="#fff" />
                </Pressable>
              )}
              {drafts.length > 1 && (
                <Pressable
                  style={styles.iconButton}
                  onPress={removeCurrent}
                  accessibilityRole="button"
                  accessibilityLabel="Remove from selection"
                >
                  <Trash2 size={20} color="#fff" />
                </Pressable>
              )}
            </View>
          </View>

          <View style={styles.stage}>
            {current.type === 'image' ? (
              <Image
                source={{ uri: current.uri }}
                style={styles.media}
                resizeMode="contain"
              />
            ) : (
              <Video
                key={current.uri}
                source={{ uri: current.uri }}
                style={styles.media}
                videoStyle={videoStyle}
                resizeMode={ResizeMode.CONTAIN}
                useNativeControls
              />
            )}
          </View>

          {drafts.length > 1 && (
            <ScrollView
              horizontal
              showsHorizontalScrollIndicator={false}
              style={styles.strip}
              contentContainerStyle={styles.stripContent}
              keyboardShouldPersistTaps="handled"
            >
              {drafts.map((item, i) => (
                <Pressable
                  key={`${item.uri}-${i}`}
                  onPress={() => setIndex(i)}
                  style={[styles.thumb, i === index && styles.thumbActive]}
                  accessibilityRole="button"
                  accessibilityState={{ selected: i === index }}
                  accessibilityLabel={`Item ${i + 1}`}
                >
                  {item.type === 'image' ? (
                    <Image
                      source={{ uri: item.uri }}
                      style={styles.thumbImage}
                    />
                  ) : (
                    <Play size={18} color="#fff" fill="#fff" />
                  )}
                </Pressable>
              ))}
            </ScrollView>
          )}

          <View
            style={[
              styles.footer,
              { paddingBottom: Math.max(insets.bottom, 12) },
            ]}
          >
            <TextInput
              style={styles.caption}
              value={caption}
              onChangeText={setCaption}
              placeholder="Add a caption"
              placeholderTextColor={colors.textFaint}
              accessibilityLabel="Caption"
              multiline
              maxLength={500}
              {...(Platform.OS === 'web' ? { rows: 1 } : {})}
            />
            <Pressable
              style={styles.send}
              onPress={() => onSend(drafts, caption)}
              accessibilityRole="button"
              accessibilityLabel={
                drafts.length > 1 ? `Send ${drafts.length} items` : 'Send'
              }
            >
              {drafts.length > 1 && (
                <Text style={styles.sendCount}>{drafts.length}</Text>
              )}
              <SendHorizontal size={21} color={colors.onPrimary} />
            </Pressable>
          </View>
        </KeyboardView>
      )}
    </Modal>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: '#000' },
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: 8,
    minHeight: 48,
  },
  iconButton: {
    width: 44,
    height: 44,
    alignItems: 'center',
    justifyContent: 'center',
  },
  counter: {
    position: 'absolute',
    left: 100,
    right: 100,
    textAlign: 'center',
    color: '#fff',
    fontSize: 15,
    fontWeight: '600',
  },
  tools: { flexDirection: 'row' },
  stage: { flex: 1, marginVertical: 8 },
  media: { width: '100%', height: '100%' },
  strip: { flexGrow: 0 },
  stripContent: { gap: 8, paddingHorizontal: 14, paddingVertical: 6 },
  thumb: {
    width: 54,
    height: 54,
    borderRadius: 10,
    overflow: 'hidden',
    borderWidth: 2,
    borderColor: 'transparent',
    backgroundColor: colors.surfaceRaised,
    alignItems: 'center',
    justifyContent: 'center',
  },
  thumbActive: { borderColor: colors.primary },
  thumbImage: { width: '100%', height: '100%' },
  footer: {
    flexDirection: 'row',
    alignItems: 'flex-end',
    gap: 10,
    paddingHorizontal: 14,
    paddingTop: 8,
  },
  caption: {
    flex: 1,
    minHeight: 46,
    maxHeight: 110,
    borderRadius: 23,
    paddingHorizontal: 18,
    paddingTop: 12,
    paddingBottom: 12,
    color: '#fff',
    fontSize: 16,
    lineHeight: 22,
    backgroundColor: colors.surfaceRaised,
    outlineStyle: 'none' as any,
  },
  send: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 7,
    minWidth: 46,
    height: 46,
    paddingHorizontal: 12,
    borderRadius: 23,
    backgroundColor: colors.primary,
  },
  sendCount: { color: colors.onPrimary, fontSize: 16, fontWeight: '800' },
});
