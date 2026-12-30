import {
  View,
  Modal,
  TouchableOpacity,
  StyleSheet,
  ActivityIndicator,
  Image as RNImage,
  Platform,
  FlatList,
  Text,
  useWindowDimensions,
} from 'react-native';
import { useState, useEffect, useRef, useCallback } from 'react';
import { Video, ResizeMode } from 'expo-av';
import { ChevronLeft, ChevronRight, Pause, Play, X } from 'lucide-react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { videoStyle } from '@/components/ui/videoStyle';
import { useMedia } from '@/hooks/useMedia';
import { Media } from '@/types/chat';

function useWebProtect(ref: React.RefObject<View | null>) {
  useEffect(() => {
    if (Platform.OS !== 'web' || !ref.current) return;
    const el = ref.current as any;
    if (!el) return;
    const node = el instanceof HTMLElement ? el : (el._nativeTag ?? el);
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
      (vid as any).controlsList?.add('nodownload');
    });

    return () => {
      node.removeEventListener('contextmenu', block);
      node.removeEventListener('dragstart', block);
    };
  });
}

interface MediaItem {
  id: string;
  media: Media;
}

interface MediaViewerProps {
  items: MediaItem[];
  initialIndex: number;
  onClose: () => void;
}

function LoadFailed({ onRetry }: { onRetry: () => void }) {
  return (
    <TouchableOpacity
      style={styles.failed}
      onPress={onRetry}
      accessibilityRole="button"
    >
      <Text style={styles.counterText}>
        Couldn’t load this. Tap to try again.
      </Text>
    </TouchableOpacity>
  );
}

function ImageItem({ item, isActive }: { item: MediaItem; isActive: boolean }) {
  const { width, height } = useWindowDimensions();
  const [loading, setLoading] = useState(true);
  const [near, setNear] = useState(isActive);
  const { uri, failed, retry } = useMedia(item.media, near);
  const mediaRef = useRef<View>(null);
  useWebProtect(mediaRef);

  useEffect(() => {
    if (isActive) setNear(true);
  }, [isActive]);

  return (
    <View ref={mediaRef} style={[styles.itemContainer, { width, height }]}>
      {loading && !failed && (
        <View style={styles.loadingOverlay}>
          <ActivityIndicator size="large" color="#4CAF50" />
        </View>
      )}
      {failed && <LoadFailed onRetry={retry} />}
      <RNImage
        source={uri ? { uri } : undefined}
        style={{ width, height }}
        resizeMode="contain"
        onLoadEnd={() => setLoading(false)}
      />
    </View>
  );
}

function VideoItem({ item, isActive }: { item: MediaItem; isActive: boolean }) {
  const { width, height } = useWindowDimensions();
  const [loading, setLoading] = useState(true);
  const [near, setNear] = useState(isActive);
  const { uri, failed, retry } = useMedia(item.media, near);
  const [isPlaying, setIsPlaying] = useState(false);
  const videoRef = useRef<Video>(null);
  const containerRef = useRef<View>(null);
  useWebProtect(containerRef);

  useEffect(() => {
    if (isActive) setNear(true);
  }, [isActive]);

  useEffect(() => {
    if (!isActive && videoRef.current) {
      videoRef.current.pauseAsync();
      setIsPlaying(false);
    }
  }, [isActive]);

  const togglePlay = async () => {
    if (!videoRef.current) return;
    if (isPlaying) {
      await videoRef.current.pauseAsync();
      setIsPlaying(false);
    } else {
      await videoRef.current.playAsync();
      setIsPlaying(true);
    }
  };

  return (
    <View ref={containerRef} style={[styles.itemContainer, { width, height }]}>
      {loading && !failed && (
        <View style={styles.loadingOverlay}>
          <ActivityIndicator size="large" color="#4CAF50" />
        </View>
      )}
      {failed && <LoadFailed onRetry={retry} />}
      <TouchableOpacity
        style={[styles.videoTouchable, { width, height }]}
        activeOpacity={1}
        onPress={togglePlay}
      >
        <Video
          ref={videoRef}
          source={uri ? { uri } : undefined}
          style={{ width, height: height * 0.7 }}
          videoStyle={videoStyle}
          useNativeControls={false}
          resizeMode={ResizeMode.CONTAIN}
          onLoad={() => setLoading(false)}
          onPlaybackStatusUpdate={(status: any) => {
            if (status.didJustFinish) setIsPlaying(false);
          }}
          shouldPlay={false}
        />
        {!isPlaying && !loading && (
          <View style={styles.playOverlay}>
            <View style={styles.playCircle}>
              <Play
                size={32}
                color="#fff"
                fill="#fff"
                style={{ marginLeft: 3 }}
              />
            </View>
          </View>
        )}
        {isPlaying && (
          <View style={[styles.pauseIndicator, { bottom: height * 0.18 }]}>
            <Pause size={14} color="rgba(255,255,255,0.6)" />
          </View>
        )}
      </TouchableOpacity>
    </View>
  );
}

function PageDots({ total, current }: { total: number; current: number }) {
  if (total <= 1 || total > 20) return null;
  return (
    <View style={styles.dotsRow}>
      {Array.from({ length: total }).map((_, i) => (
        <View key={i} style={[styles.dot, i === current && styles.dotActive]} />
      ))}
    </View>
  );
}

export function MediaViewer({
  items,
  initialIndex,
  onClose,
}: MediaViewerProps) {
  const insets = useSafeAreaInsets();
  const { width } = useWindowDimensions();
  const flatListRef = useRef<FlatList>(null);
  const [currentIndex, setCurrentIndex] = useState(initialIndex);
  const lastIndex = items.length - 1;

  const goTo = useCallback(
    (index: number) => {
      if (index < 0 || index > lastIndex) return;
      flatListRef.current?.scrollToOffset({
        offset: index * width,
        animated: true,
      });
      setCurrentIndex(index);
    },
    [lastIndex, width],
  );

  useEffect(() => {
    if (Platform.OS !== 'web') return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'ArrowLeft') goTo(currentIndex - 1);
      if (e.key === 'ArrowRight') goTo(currentIndex + 1);
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [currentIndex, goTo]);

  const handleScrollEnd = useCallback(
    (event: any) => {
      const index = Math.round(event.nativeEvent.contentOffset.x / width);
      if (index >= 0 && index <= lastIndex) setCurrentIndex(index);
    },
    [lastIndex, width],
  );

  const renderItem = useCallback(
    ({ item, index }: { item: MediaItem; index: number }) => {
      const isActive = index === currentIndex;
      if (item.media.kind === 'video') {
        return <VideoItem item={item} isActive={isActive} />;
      }
      return <ImageItem item={item} isActive={isActive} />;
    },
    [currentIndex],
  );

  return (
    <Modal visible transparent animationType="fade" onRequestClose={onClose}>
      <View style={styles.container}>
        <View
          style={[styles.toolbar, { paddingTop: Math.max(insets.top, 12) }]}
        >
          <TouchableOpacity
            style={styles.toolbarBtn}
            onPress={onClose}
            accessibilityRole="button"
            accessibilityLabel="Close"
            hitSlop={{ top: 10, bottom: 10, left: 10, right: 10 }}
          >
            <X size={22} color="#fff" />
          </TouchableOpacity>

          {items.length > 1 && (
            <View style={styles.counterPill}>
              <Text style={styles.counterText}>
                {currentIndex + 1} / {items.length}
              </Text>
            </View>
          )}

          <View style={{ width: 40 }} />
        </View>

        <View style={styles.galleryWrap}>
          <FlatList
            ref={flatListRef}
            data={items}
            horizontal
            pagingEnabled
            showsHorizontalScrollIndicator={false}
            keyExtractor={(item) => item.id}
            renderItem={renderItem}
            onScroll={handleScrollEnd}
            scrollEventThrottle={32}
            initialScrollIndex={initialIndex}
            getItemLayout={(_, index) => ({
              length: width,
              offset: width * index,
              index,
            })}
          />
        </View>

        {Platform.OS === 'web' && currentIndex > 0 && (
          <TouchableOpacity
            style={[styles.arrow, { left: 16 }]}
            onPress={() => goTo(currentIndex - 1)}
            accessibilityLabel="Previous"
          >
            <ChevronLeft size={26} color="#fff" />
          </TouchableOpacity>
        )}
        {Platform.OS === 'web' && currentIndex < lastIndex && (
          <TouchableOpacity
            style={[styles.arrow, { right: 16 }]}
            onPress={() => goTo(currentIndex + 1)}
            accessibilityLabel="Next"
          >
            <ChevronRight size={26} color="#fff" />
          </TouchableOpacity>
        )}

        <PageDots total={items.length} current={currentIndex} />
      </View>
    </Modal>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: 'rgba(0, 0, 0, 0.97)',
  },
  toolbar: {
    position: 'absolute',
    top: 0,
    left: 0,
    right: 0,
    zIndex: 20,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: 16,
    paddingBottom: 14,
    backgroundColor: 'rgba(0, 0, 0, 0.5)',
  },
  toolbarBtn: {
    width: 40,
    height: 40,
    borderRadius: 20,
    backgroundColor: 'rgba(255, 255, 255, 0.1)',
    justifyContent: 'center',
    alignItems: 'center',
  },
  counterPill: {
    backgroundColor: 'rgba(255, 255, 255, 0.1)',
    paddingHorizontal: 14,
    paddingVertical: 6,
    borderRadius: 16,
  },
  counterText: {
    color: '#fff',
    fontSize: 14,
    fontWeight: '600',
  },
  arrow: {
    position: 'absolute',
    top: '50%',
    marginTop: -24,
    width: 48,
    height: 48,
    borderRadius: 24,
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: 'rgba(255, 255, 255, 0.12)',
  },
  galleryWrap: {
    flex: 1,
  },
  itemContainer: {
    justifyContent: 'center',
    alignItems: 'center',
  },
  failed: {
    ...StyleSheet.absoluteFillObject,
    alignItems: 'center',
    justifyContent: 'center',
    zIndex: 2,
  },
  loadingOverlay: {
    ...StyleSheet.absoluteFillObject,
    justifyContent: 'center',
    alignItems: 'center',
    zIndex: 1,
  },
  videoTouchable: {
    justifyContent: 'center',
    alignItems: 'center',
  },
  playOverlay: {
    ...StyleSheet.absoluteFillObject,
    justifyContent: 'center',
    alignItems: 'center',
  },
  playCircle: {
    width: 72,
    height: 72,
    borderRadius: 36,
    backgroundColor: 'rgba(0, 0, 0, 0.55)',
    borderWidth: 2,
    borderColor: 'rgba(255, 255, 255, 0.2)',
    justifyContent: 'center',
    alignItems: 'center',
  },
  pauseIndicator: {
    position: 'absolute',
    alignSelf: 'center',
    backgroundColor: 'rgba(0, 0, 0, 0.4)',
    paddingHorizontal: 12,
    paddingVertical: 6,
    borderRadius: 12,
  },
  dotsRow: {
    position: 'absolute',
    bottom: Platform.OS === 'ios' ? 48 : Platform.OS === 'web' ? 24 : 36,
    left: 0,
    right: 0,
    flexDirection: 'row',
    justifyContent: 'center',
    alignItems: 'center',
    zIndex: 20,
  },
  dot: {
    width: 6,
    height: 6,
    borderRadius: 3,
    backgroundColor: 'rgba(255, 255, 255, 0.3)',
    marginHorizontal: 3,
  },
  dotActive: {
    width: 8,
    height: 8,
    borderRadius: 4,
    backgroundColor: '#fff',
  },
});
