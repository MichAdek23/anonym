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
} from 'react-native';
import { useState, useEffect, useRef, useCallback } from 'react';
import { Video, ResizeMode } from 'expo-av';
import { X, Download, Share2, Play, Pause } from 'lucide-react-native';
import * as FileSystem from 'expo-file-system';
import * as MediaLibrary from 'expo-media-library';
import * as Sharing from 'expo-sharing';
import { MediaCacheService } from '@/lib/mediaCacheService';
import { PermissionsService } from '@/lib/permissionsService';
import { useScreenshotProtection } from '@/hooks/useScreenshotProtection';

function useWebProtect(ref: React.RefObject<View | null>) {
  useEffect(() => {
    if (Platform.OS !== 'web' || !ref.current) return;
    const el = ref.current as any;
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

const { width: SCREEN_W, height: SCREEN_H } = Dimensions.get('window');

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

function ImageItem({ item, isActive }: { item: MediaItem; isActive: boolean }) {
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
        if (cached && mounted) setCachedUrl(cached);
      } catch {
        if (mounted) setCachedUrl(item.url);
      }
    };
    if (isActive) loadMedia();
    return () => { mounted = false; };
  }, [item.url, isActive]);

  return (
    <View ref={mediaRef} style={styles.itemContainer}>
      {loading && (
        <View style={styles.loadingOverlay}>
          <ActivityIndicator size="large" color="#4CAF50" />
        </View>
      )}
      <RNImage
        source={{ uri: cachedUrl }}
        style={styles.fullMedia}
        resizeMode="contain"
        onLoadStart={() => setLoading(true)}
        onLoadEnd={() => setLoading(false)}
      />
    </View>
  );
}

function VideoItem({ item, isActive }: { item: MediaItem; isActive: boolean }) {
  const [loading, setLoading] = useState(true);
  const [cachedUrl, setCachedUrl] = useState<string>(item.url);
  const [isPlaying, setIsPlaying] = useState(false);
  const videoRef = useRef<Video>(null);
  const containerRef = useRef<View>(null);
  useWebProtect(containerRef);

  useEffect(() => {
    let mounted = true;
    const loadMedia = async () => {
      try {
        setLoading(true);
        const cached = await MediaCacheService.getMediaUrl(item.url);
        if (cached && mounted) setCachedUrl(cached);
      } catch {
        if (mounted) setCachedUrl(item.url);
      }
    };
    if (isActive) loadMedia();
    return () => { mounted = false; };
  }, [item.url, isActive]);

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
    <View ref={containerRef} style={styles.itemContainer}>
      {loading && (
        <View style={styles.loadingOverlay}>
          <ActivityIndicator size="large" color="#4CAF50" />
        </View>
      )}
      <TouchableOpacity
        style={styles.videoTouchable}
        activeOpacity={1}
        onPress={togglePlay}
      >
        <Video
          ref={videoRef}
          source={{ uri: cachedUrl }}
          style={styles.videoPlayer}
          useNativeControls={false}
          resizeMode={ResizeMode.CONTAIN}
          onLoadStart={() => setLoading(true)}
          onLoad={() => setLoading(false)}
          onPlaybackStatusUpdate={(status: any) => {
            if (status.didJustFinish) setIsPlaying(false);
          }}
          shouldPlay={false}
        />
        {!isPlaying && !loading && (
          <View style={styles.playOverlay}>
            <View style={styles.playCircle}>
              <Play size={32} color="#fff" fill="#fff" style={{ marginLeft: 3 }} />
            </View>
          </View>
        )}
        {isPlaying && (
          <View style={styles.pauseIndicator}>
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
        <View
          key={i}
          style={[styles.dot, i === current && styles.dotActive]}
        />
      ))}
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
  const [saving, setSaving] = useState(false);
  const mediaList = allMedia || [{ url: mediaUrl, type: mediaType }];

  useScreenshotProtection();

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

  const handleScroll = useCallback((event: any) => {
    const offsetX = event.nativeEvent.contentOffset.x;
    const index = Math.round(offsetX / SCREEN_W);
    if (index >= 0 && index < mediaList.length) {
      setCurrentIndex(index);
    }
  }, [mediaList.length]);

  const currentItem = mediaList[currentIndex];

  const handleSave = async () => {
    if (!currentItem || saving) return;
    setSaving(true);
    try {
      if (Platform.OS === 'web') {
        const link = document.createElement('a');
        link.href = currentItem.url;
        link.download = `media_${Date.now()}.${currentItem.type === 'video' ? 'mp4' : 'jpg'}`;
        link.target = '_blank';
        document.body.appendChild(link);
        link.click();
        document.body.removeChild(link);
      } else if (PermissionsService.isMediaLibraryAvailable()) {
        const ext = currentItem.type === 'video' ? 'mp4' : 'jpg';
        const localUri = `${FileSystem.cacheDirectory}save_${Date.now()}.${ext}`;
        await FileSystem.downloadAsync(currentItem.url, localUri);
        await MediaLibrary.saveToLibraryAsync(localUri);
        await FileSystem.deleteAsync(localUri, { idempotent: true });
      }
    } catch (err) {
      console.error('Save failed:', err);
    } finally {
      setSaving(false);
    }
  };

  const handleShare = async () => {
    if (!currentItem) return;
    try {
      if (Platform.OS === 'web') {
        if (navigator.share) {
          await navigator.share({ url: currentItem.url });
        }
      } else {
        const ext = currentItem.type === 'video' ? 'mp4' : 'jpg';
        const localUri = `${FileSystem.cacheDirectory}share_${Date.now()}.${ext}`;
        await FileSystem.downloadAsync(currentItem.url, localUri);
        await Sharing.shareAsync(localUri);
        await FileSystem.deleteAsync(localUri, { idempotent: true });
      }
    } catch (err) {
      console.error('Share failed:', err);
    }
  };

  const renderItem = useCallback(({ item, index }: { item: MediaItem; index: number }) => {
    const isActive = index === currentIndex;
    if (item.type === 'video') {
      return <VideoItem item={item} isActive={isActive} />;
    }
    return <ImageItem item={item} isActive={isActive} />;
  }, [currentIndex]);

  return (
    <Modal visible={visible} transparent animationType="fade" onRequestClose={onClose}>
      <View style={styles.container}>
        <View style={styles.toolbar}>
          <TouchableOpacity
            style={styles.toolbarBtn}
            onPress={onClose}
            hitSlop={{ top: 10, bottom: 10, left: 10, right: 10 }}
          >
            <X size={22} color="#fff" />
          </TouchableOpacity>

          {mediaList.length > 1 && (
            <View style={styles.counterPill}>
              <Text style={styles.counterText}>
                {currentIndex + 1} / {mediaList.length}
              </Text>
            </View>
          )}

          <View style={styles.toolbarRight}>
            <TouchableOpacity
              style={styles.toolbarBtn}
              onPress={handleShare}
              hitSlop={{ top: 10, bottom: 10, left: 10, right: 10 }}
            >
              <Share2 size={20} color="#fff" />
            </TouchableOpacity>
            <TouchableOpacity
              style={[styles.toolbarBtn, { marginLeft: 10 }]}
              onPress={handleSave}
              disabled={saving}
              hitSlop={{ top: 10, bottom: 10, left: 10, right: 10 }}
            >
              {saving ? (
                <ActivityIndicator size="small" color="#fff" />
              ) : (
                <Download size={20} color="#fff" />
              )}
            </TouchableOpacity>
          </View>
        </View>

        <View style={styles.galleryWrap}>
          <FlatList
            ref={flatListRef}
            data={mediaList}
            horizontal
            pagingEnabled
            showsHorizontalScrollIndicator={false}
            keyExtractor={(item, index) => `${item.url}-${index}`}
            renderItem={renderItem}
            onScroll={handleScroll}
            scrollEventThrottle={16}
            getItemLayout={(_, index) => ({
              length: SCREEN_W,
              offset: SCREEN_W * index,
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

        <PageDots total={mediaList.length} current={currentIndex} />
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
    paddingTop: Platform.OS === 'ios' ? 56 : Platform.OS === 'web' ? 20 : 44,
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
  toolbarRight: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  galleryWrap: {
    flex: 1,
  },
  itemContainer: {
    width: SCREEN_W,
    height: SCREEN_H,
    justifyContent: 'center',
    alignItems: 'center',
  },
  fullMedia: {
    width: SCREEN_W,
    height: SCREEN_H,
  },
  loadingOverlay: {
    ...StyleSheet.absoluteFillObject,
    justifyContent: 'center',
    alignItems: 'center',
    zIndex: 1,
  },
  videoTouchable: {
    width: SCREEN_W,
    height: SCREEN_H,
    justifyContent: 'center',
    alignItems: 'center',
  },
  videoPlayer: {
    width: SCREEN_W,
    height: SCREEN_H * 0.7,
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
    bottom: SCREEN_H * 0.18,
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
