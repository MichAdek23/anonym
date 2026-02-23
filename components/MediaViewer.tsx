import {
  View,
  Modal,
  TouchableOpacity,
  StyleSheet,
  Dimensions,
  ActivityIndicator,
  Image as RNImage,
  Platform,
  FlatList,
  Text,
  ScrollView,
} from 'react-native';
import { useState, useEffect, useRef } from 'react';
import { Video, ResizeMode } from 'expo-av';
import { X } from 'lucide-react-native';
import { MediaCacheService } from '@/lib/mediaCacheService';
import { useScreenshotProtection } from '@/hooks/useScreenshotProtection';

function useWebProtect(ref: React.RefObject<View | null>) {
  useEffect(() => {
    if (Platform.OS !== 'web' || !ref.current) return;
    const el = (ref.current as any);
    if (!el) return;
    const node = el instanceof HTMLElement ? el : el._nativeTag ?? el;
    if (!(node instanceof HTMLElement)) return;

    const block = (e: Event) => e.preventDefault();
    node.addEventListener('contextmenu', block);
    node.addEventListener('dragstart', block);
    node.style.userSelect = 'none';
    node.style.webkitUserSelect = 'none';

    const imgs = node.querySelectorAll('img');
    imgs.forEach((img: HTMLImageElement) => {
      img.addEventListener('contextmenu', block);
      img.addEventListener('dragstart', block);
      img.style.pointerEvents = 'none';
    });

    const videos = node.querySelectorAll('video');
    videos.forEach((vid: HTMLVideoElement) => {
      vid.addEventListener('contextmenu', block);
      vid.controlsList?.add('nodownload');
    });

    return () => {
      node.removeEventListener('contextmenu', block);
      node.removeEventListener('dragstart', block);
    };
  });
}

const { width, height } = Dimensions.get('window');

interface MediaItem {
  url: string;
  type: 'image' | 'video';
}

interface MediaViewerProps {
  visible: boolean;
  mediaUrl: string;
  mediaType: 'image' | 'video';
  allMedia?: MediaItem[];
  initialIndex?: number;
  onClose: () => void;
}

interface MediaItemComponentProps {
  item: MediaItem;
  isActive: boolean;
}

function MediaItemComponent({ item, isActive }: MediaItemComponentProps) {
  const [loading, setLoading] = useState(true);
  const [cachedUrl, setCachedUrl] = useState<string>(item.url);
  const mediaRef = useRef<View>(null);
  useWebProtect(mediaRef);

  useEffect(() => {
    let mounted = true;

    const loadMedia = async () => {
      try {
        setLoading(true);
        const cached = await MediaCacheService.getMediaUrl(item.url);
        if (cached && mounted) {
          setCachedUrl(cached);
        }
      } catch (err) {
        console.error('Error loading cached media in viewer:', err);
        if (mounted) {
          setCachedUrl(item.url);
        }
      }
    };

    if (isActive) {
      loadMedia();
    }

    return () => {
      mounted = false;
    };
  }, [item.url, isActive]);

  return (
    <View ref={mediaRef} style={styles.mediaContainer}>
      {loading && (
        <View style={styles.loadingContainer}>
          <ActivityIndicator size="large" color="#4CAF50" />
        </View>
      )}

      {item.type === 'image' ? (
        <RNImage
          source={{ uri: cachedUrl }}
          style={styles.media}
          resizeMode="contain"
          onLoadStart={() => setLoading(true)}
          onLoadEnd={() => setLoading(false)}
        />
      ) : (
        <Video
          source={{ uri: cachedUrl }}
          style={styles.media}
          useNativeControls
          resizeMode={ResizeMode.CONTAIN}
          onLoadStart={() => setLoading(true)}
          onLoad={() => setLoading(false)}
          shouldPlay={isActive}
        />
      )}
    </View>
  );
}

export function MediaViewer({
  visible,
  mediaUrl,
  mediaType,
  allMedia,
  initialIndex = 0,
  onClose,
}: MediaViewerProps) {
  const flatListRef = useRef<FlatList>(null);
  const [currentIndex, setCurrentIndex] = useState(initialIndex);
  const mediaList = allMedia || [{ url: mediaUrl, type: mediaType }];

  useEffect(() => {
    if (visible && allMedia && initialIndex !== undefined) {
      setTimeout(() => {
        flatListRef.current?.scrollToIndex({
          index: initialIndex,
          animated: false,
        });
        setCurrentIndex(initialIndex);
      }, 100);
    }
  }, [visible, initialIndex, allMedia]);

  useScreenshotProtection();

  const handleScroll = (event: any) => {
    const offsetX = event.nativeEvent.contentOffset.x;
    const index = Math.round(offsetX / width);
    if (index !== currentIndex && index >= 0 && index < mediaList.length) {
      setCurrentIndex(index);
    }
  };

  return (
    <Modal visible={visible} transparent animationType="fade" onRequestClose={onClose}>
      <View style={styles.container}>
        <TouchableOpacity style={styles.closeButton} onPress={onClose}>
          <View style={styles.closeButtonCircle}>
            <X size={24} color="#fff" />
          </View>
        </TouchableOpacity>

        {mediaList.length > 1 && (
          <View style={styles.counterContainer}>
            <Text style={styles.counterText}>
              {currentIndex + 1} / {mediaList.length}
            </Text>
          </View>
        )}

        <View style={{ flex: 1 }}>
          <FlatList
            ref={flatListRef}
            data={mediaList}
            horizontal
            pagingEnabled
            showsHorizontalScrollIndicator={false}
            keyExtractor={(item, index) => `${item.url}-${index}`}
            renderItem={({ item, index }) => (
              <MediaItemComponent item={item} isActive={index === currentIndex} />
            )}
            onScroll={handleScroll}
            scrollEventThrottle={16}
            getItemLayout={(data, index) => ({
              length: width,
              offset: width * index,
              index,
            })}
            onScrollToIndexFailed={(info) => {
              setTimeout(() => {
                flatListRef.current?.scrollToIndex({
                  index: info.index,
                  animated: false,
                });
              }, 100);
            }}
          />
        </View>
      </View>
    </Modal>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: 'rgba(0, 0, 0, 0.95)',
    justifyContent: 'center',
    alignItems: 'center',
  },
  closeButton: {
    position: 'absolute',
    top: 50,
    right: 20,
    zIndex: 10,
  },
  closeButtonCircle: {
    width: 40,
    height: 40,
    borderRadius: 20,
    backgroundColor: 'rgba(0, 0, 0, 0.6)',
    justifyContent: 'center',
    alignItems: 'center',
  },
  counterContainer: {
    position: 'absolute',
    top: 50,
    left: 0,
    right: 0,
    alignItems: 'center',
    zIndex: 10,
  },
  counterText: {
    color: '#fff',
    fontSize: 16,
    fontWeight: '600',
    backgroundColor: 'rgba(0, 0, 0, 0.6)',
    paddingHorizontal: 16,
    paddingVertical: 8,
    borderRadius: 20,
  },
  mediaContainer: {
    width: width,
    height: height,
    justifyContent: 'center',
    alignItems: 'center',
  },
  media: {
    width: width,
    height: height,
  },
  loadingContainer: {
    position: 'absolute',
    justifyContent: 'center',
    alignItems: 'center',
  },
});
