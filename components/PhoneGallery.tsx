import { useCallback, useEffect, useRef, useState } from 'react';
import {
  ActivityIndicator,
  FlatList,
  Image,
  Modal,
  Platform,
  Pressable,
  StyleSheet,
  Text,
  View,
  useWindowDimensions,
} from 'react-native';
import * as MediaLibrary from 'expo-media-library';
import { Camera, Check, Images, X } from 'lucide-react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { MAX_MEDIA_SELECTION, MediaSelection } from '@/lib/media';
import { tapFeedback } from '@/lib/haptics';
import { colors } from '@/lib/theme';

const PAGE_SIZE = 60;
const GAP = 2;

type Filter = 'all' | 'photo' | 'video';

const FILTERS: { id: Filter; label: string }[] = [
  { id: 'all', label: 'All' },
  { id: 'photo', label: 'Photos' },
  { id: 'video', label: 'Videos' },
];

interface PhoneGalleryProps {
  visible: boolean;
  onClose: () => void;
  onSelect: (items: MediaSelection[]) => void;
  onOpenCamera: () => void;
  /** Called when this gallery can't read the library, to use the system picker instead. */
  onUnavailable: () => void;
}

function formatDuration(seconds: number) {
  const total = Math.round(seconds);
  return `${Math.floor(total / 60)}:${(total % 60).toString().padStart(2, '0')}`;
}

export function PhoneGallery({
  visible,
  onClose,
  onSelect,
  onOpenCamera,
  onUnavailable,
}: PhoneGalleryProps) {
  const insets = useSafeAreaInsets();
  const { width } = useWindowDimensions();
  const [filter, setFilter] = useState<Filter>('all');
  const [assets, setAssets] = useState<MediaLibrary.Asset[]>([]);
  const [selected, setSelected] = useState<MediaLibrary.Asset[]>([]);
  const [loading, setLoading] = useState(true);
  const [preparing, setPreparing] = useState(false);
  const [limitedAccess, setLimitedAccess] = useState(false);
  const cursor = useRef<string | undefined>(undefined);
  const hasMore = useRef(true);
  const fetching = useRef(false);
  const request = useRef(0);

  const onUnavailableRef = useRef(onUnavailable);
  onUnavailableRef.current = onUnavailable;

  const columns = Math.max(3, Math.floor(width / 130));
  const size = (width - GAP * (columns - 1)) / columns;

  const loadPage = useCallback(async (kind: Filter, reset: boolean) => {
    if (!reset && (fetching.current || !hasMore.current)) return;
    const id = reset ? ++request.current : request.current;
    fetching.current = true;
    if (reset) {
      cursor.current = undefined;
      setAssets([]);
    }
    setLoading(true);

    try {
      const page = await MediaLibrary.getAssetsAsync({
        first: PAGE_SIZE,
        after: cursor.current,
        mediaType: kind === 'all' ? ['photo', 'video'] : [kind],
        sortBy: MediaLibrary.SortBy.creationTime,
      });
      if (id !== request.current) return;
      cursor.current = page.endCursor;
      hasMore.current = page.hasNextPage;
      setAssets((prev) => (reset ? page.assets : [...prev, ...page.assets]));
    } catch (error) {
      if (id !== request.current) return;
      console.error('Error loading gallery:', error);
      if (reset) onUnavailableRef.current();
    }
    fetching.current = false;
    setLoading(false);
  }, []);

  useEffect(() => {
    if (!visible) return;
    let active = true;
    setSelected([]);
    setPreparing(false);
    setFilter('all');

    (async () => {
      try {
        let permission = await MediaLibrary.getPermissionsAsync(false, [
          'photo',
          'video',
        ]);
        if (!permission.granted) {
          permission = await MediaLibrary.requestPermissionsAsync(false, [
            'photo',
            'video',
          ]);
        }
        if (!active) return;
        if (!permission.granted) {
          onUnavailableRef.current();
          return;
        }
        setLimitedAccess(permission.accessPrivileges === 'limited');
        loadPage('all', true);
      } catch (error) {
        console.error('Gallery permission error:', error);
        if (active) onUnavailableRef.current();
      }
    })();

    return () => {
      active = false;
    };
  }, [visible, loadPage]);

  const changeFilter = (next: Filter) => {
    if (next === filter) return;
    setFilter(next);
    loadPage(next, true);
  };

  const toggle = (asset: MediaLibrary.Asset) => {
    if (preparing) return;
    tapFeedback();
    setSelected((prev) => {
      if (prev.some((a) => a.id === asset.id))
        return prev.filter((a) => a.id !== asset.id);
      return prev.length >= MAX_MEDIA_SELECTION ? prev : [...prev, asset];
    });
  };

  const confirm = async () => {
    setPreparing(true);
    try {
      const items = await Promise.all(
        selected.map(async (asset): Promise<MediaSelection> => {
          // iOS lists assets as ph:// references, which can't be uploaded or edited.
          const info =
            Platform.OS === 'ios'
              ? await MediaLibrary.getAssetInfoAsync(asset)
              : null;
          return {
            uri: info?.localUri ?? asset.uri,
            type: asset.mediaType === 'video' ? 'video' : 'image',
            width: asset.width || undefined,
            height: asset.height || undefined,
          };
        }),
      );
      onSelect(items);
    } catch (error) {
      console.error('Error preparing media:', error);
      setPreparing(false);
    }
  };

  const manageAccess = async () => {
    await MediaLibrary.presentPermissionsPickerAsync(['photo', 'video']).catch(
      () => {},
    );
    loadPage(filter, true);
  };

  const full = selected.length >= MAX_MEDIA_SELECTION;

  const renderItem = ({ item }: { item: MediaLibrary.Asset | 'camera' }) => {
    if (item === 'camera') {
      return (
        <Pressable
          style={[styles.camera, { width: size, height: size }]}
          onPress={onOpenCamera}
          accessibilityRole="button"
        >
          <Camera size={28} color={colors.text} />
          <Text style={styles.cameraText}>Camera</Text>
        </Pressable>
      );
    }
    const index = selected.findIndex((a) => a.id === item.id);
    const isSelected = index >= 0;
    const isVideo = item.mediaType === 'video';
    return (
      <Pressable
        style={{ width: size, height: size }}
        onPress={() => toggle(item)}
        accessibilityRole="checkbox"
        accessibilityState={{
          checked: isSelected,
          disabled: full && !isSelected,
        }}
        accessibilityLabel={`${isVideo ? 'Video' : 'Photo'} from ${new Date(item.creationTime).toLocaleDateString()}`}
      >
        <Image
          source={{ uri: item.uri }}
          style={[
            styles.image,
            isSelected && styles.imageSelected,
            full && !isSelected && styles.imageDimmed,
          ]}
        />
        {isVideo && (
          <View style={styles.duration}>
            <Text style={styles.durationText}>
              {formatDuration(item.duration)}
            </Text>
          </View>
        )}
        <View style={[styles.badge, isSelected && styles.badgeSelected]}>
          {isSelected && <Text style={styles.badgeText}>{index + 1}</Text>}
        </View>
      </Pressable>
    );
  };

  return (
    <Modal visible={visible} animationType="slide" onRequestClose={onClose}>
      <View
        style={[styles.container, { paddingTop: Math.max(insets.top, 12) }]}
      >
        <View style={styles.header}>
          <Pressable
            style={styles.close}
            onPress={onClose}
            accessibilityRole="button"
            accessibilityLabel="Close gallery"
          >
            <X size={24} color={colors.text} />
          </Pressable>
          <View style={styles.filters}>
            {FILTERS.map(({ id, label }) => (
              <Pressable
                key={id}
                style={[styles.filter, filter === id && styles.filterActive]}
                onPress={() => changeFilter(id)}
                accessibilityRole="tab"
                accessibilityState={{ selected: filter === id }}
              >
                <Text
                  style={[
                    styles.filterText,
                    filter === id && styles.filterTextActive,
                  ]}
                >
                  {label}
                </Text>
              </Pressable>
            ))}
          </View>
          <View style={styles.close} />
        </View>

        {limitedAccess && (
          <Pressable
            style={styles.limited}
            onPress={manageAccess}
            accessibilityRole="button"
          >
            <Text style={styles.limitedText}>
              You’ve only shared some photos with Manonym.
            </Text>
            <Text style={styles.limitedAction}>Manage</Text>
          </Pressable>
        )}

        <FlatList
          key={columns}
          data={['camera' as const, ...assets]}
          renderItem={renderItem}
          keyExtractor={(item) => (item === 'camera' ? item : item.id)}
          numColumns={columns}
          columnWrapperStyle={{ gap: GAP }}
          contentContainerStyle={{
            gap: GAP,
            paddingBottom: 110 + insets.bottom,
          }}
          onEndReached={() => loadPage(filter, false)}
          onEndReachedThreshold={0.6}
          ListFooterComponent={
            loading ? (
              <ActivityIndicator style={styles.state} color={colors.primary} />
            ) : assets.length === 0 ? (
              <View style={styles.state}>
                <Images size={30} color={colors.textFaint} />
                <Text style={styles.stateText}>
                  {filter === 'video'
                    ? 'No videos on this device yet.'
                    : 'No photos on this device yet.'}
                </Text>
              </View>
            ) : null
          }
        />

        {selected.length > 0 && (
          <View
            style={[
              styles.footer,
              { paddingBottom: Math.max(insets.bottom, 14) },
            ]}
          >
            <Text style={styles.footerText}>
              {full
                ? `${selected.length} selected (maximum)`
                : `${selected.length} selected`}
            </Text>
            <Pressable
              style={styles.next}
              onPress={confirm}
              disabled={preparing}
              accessibilityRole="button"
            >
              {preparing ? (
                <ActivityIndicator color={colors.onPrimary} />
              ) : (
                <>
                  <Text style={styles.nextText}>Next</Text>
                  <Check size={18} color={colors.onPrimary} />
                </>
              )}
            </Pressable>
          </View>
        )}
      </View>
    </Modal>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: colors.bg },
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: 6,
    paddingBottom: 10,
  },
  close: {
    width: 44,
    height: 44,
    alignItems: 'center',
    justifyContent: 'center',
  },
  filters: {
    flexDirection: 'row',
    backgroundColor: colors.surface,
    borderRadius: 18,
    padding: 3,
  },
  filter: {
    height: 32,
    paddingHorizontal: 16,
    borderRadius: 16,
    justifyContent: 'center',
  },
  filterActive: { backgroundColor: '#343b35' },
  filterText: { color: colors.textMuted, fontSize: 14, fontWeight: '600' },
  filterTextActive: { color: colors.text },
  limited: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
    padding: 14,
    backgroundColor: colors.surface,
  },
  limitedText: { flex: 1, color: colors.textMuted, fontSize: 14 },
  limitedAction: { color: '#7fd18a', fontSize: 14, fontWeight: '700' },
  camera: {
    alignItems: 'center',
    justifyContent: 'center',
    gap: 6,
    backgroundColor: colors.surfaceRaised,
  },
  cameraText: { color: colors.text, fontSize: 13 },
  image: { width: '100%', height: '100%', backgroundColor: colors.surface },
  imageSelected: { transform: [{ scale: 0.86 }], borderRadius: 10 },
  imageDimmed: { opacity: 0.35 },
  badge: {
    position: 'absolute',
    top: 7,
    right: 7,
    width: 26,
    height: 26,
    borderRadius: 13,
    borderWidth: 2,
    borderColor: '#fff',
    backgroundColor: 'rgba(0, 0, 0, 0.3)',
    alignItems: 'center',
    justifyContent: 'center',
  },
  badgeSelected: {
    backgroundColor: colors.primary,
    borderColor: colors.primary,
  },
  badgeText: { color: colors.onPrimary, fontSize: 14, fontWeight: '800' },
  duration: {
    position: 'absolute',
    left: 6,
    bottom: 6,
    borderRadius: 8,
    paddingHorizontal: 6,
    paddingVertical: 2,
    backgroundColor: 'rgba(0, 0, 0, 0.65)',
  },
  durationText: { color: '#fff', fontSize: 12, fontWeight: '600' },
  state: { paddingVertical: 48, alignItems: 'center', gap: 12 },
  stateText: { color: colors.textMuted, fontSize: 15 },
  footer: {
    position: 'absolute',
    left: 0,
    right: 0,
    bottom: 0,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: 18,
    paddingTop: 14,
    backgroundColor: colors.surface,
  },
  footerText: { color: colors.text, fontSize: 15, fontWeight: '600' },
  next: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 8,
    minWidth: 104,
    height: 46,
    borderRadius: 23,
    backgroundColor: colors.primary,
  },
  nextText: { color: colors.onPrimary, fontSize: 16, fontWeight: '700' },
});
