import {
  View,
  TouchableOpacity,
  StyleSheet,
  ActivityIndicator,
  Image as RNImage,
  Text,
  Platform,
} from 'react-native';
import { useState, useEffect, useCallback, useRef } from 'react';
import { Video, ResizeMode } from 'expo-av';
import { Play } from 'lucide-react-native';
import { MediaCacheService } from '@/lib/mediaCacheService';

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

const MAX_WIDTH = 280;
const MIN_ASPECT = 9 / 16;
const MAX_ASPECT = 16 / 9;

function clampAspect(w: number, h: number): number {
  if (w <= 0 || h <= 0) return 1;
  return Math.min(MAX_ASPECT, Math.max(MIN_ASPECT, w / h));
}

interface MediaMessageProps {
  mediaUrl: string;
  mediaType: 'image' | 'video';
  onPress: () => void;
  onMediaLoaded?: () => void;
}

export function MediaMessage({ mediaUrl, mediaType, onPress, onMediaLoaded }: MediaMessageProps) {
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(false);
  const [cachedUrl, setCachedUrl] = useState<string>(mediaUrl);
  const [aspectRatio, setAspectRatio] = useState<number | null>(null);
  const containerRef = useRef<View>(null);
  useWebProtect(containerRef);

  useEffect(() => {
    let mounted = true;

    const loadMedia = async () => {
      try {
        setLoading(true);
        setError(false);

        const cached = await MediaCacheService.getCachedMedia(mediaUrl);

        if (cached && mounted) {
          setCachedUrl(cached);
          setLoading(false);
        } else {
          const expiresAt = new Date();
          expiresAt.setDate(expiresAt.getDate() + 7);

          const downloadedPath = await MediaCacheService.cacheMedia(
            mediaUrl,
            mediaType,
            expiresAt
          );

          if (mounted) {
            setCachedUrl(downloadedPath);
            setLoading(false);
          }
        }
      } catch (err) {
        console.error('Error loading cached media:', err);
        if (mounted) {
          setCachedUrl(mediaUrl);
          setLoading(false);
        }
      }
    };

    loadMedia();

    return () => {
      mounted = false;
    };
  }, [mediaUrl, mediaType]);

  useEffect(() => {
    if (mediaType !== 'image' || !cachedUrl) return;

    if (Platform.OS === 'web') {
      const img = new window.Image();
      img.onload = () => {
        setAspectRatio(clampAspect(img.naturalWidth, img.naturalHeight));
      };
      img.src = cachedUrl;
    } else {
      RNImage.getSize(
        cachedUrl,
        (w, h) => setAspectRatio(clampAspect(w, h)),
        () => {}
      );
    }
  }, [cachedUrl, mediaType]);

  const handleImageLoad = useCallback((e: any) => {
    if (aspectRatio === null) {
      const source = e?.nativeEvent?.source;
      if (source?.width && source?.height) {
        setAspectRatio(clampAspect(source.width, source.height));
      }
    }
    setLoading(false);
    onMediaLoaded?.();
  }, [aspectRatio, onMediaLoaded]);

  if (error) {
    return (
      <View style={styles.errorContainer}>
        <Text style={styles.errorText}>Failed to load {mediaType}</Text>
      </View>
    );
  }

  return (
    <TouchableOpacity
      ref={containerRef as any}
      style={[styles.container, { aspectRatio: aspectRatio ?? 1 }]}
      onPress={onPress}
      activeOpacity={0.9}>
      {loading && (
        <View style={styles.loadingOverlay}>
          <ActivityIndicator size="large" color="#4CAF50" />
        </View>
      )}

      {mediaType === 'image' ? (
        <RNImage
          source={{ uri: cachedUrl }}
          style={styles.media}
          resizeMode="cover"
          onLoad={handleImageLoad}
          onError={() => {
            setLoading(false);
            setError(true);
          }}
        />
      ) : (
        <View style={styles.videoContainer}>
          <Video
            source={{ uri: cachedUrl }}
            style={styles.media}
            resizeMode={ResizeMode.CONTAIN}
            onLoad={(status: any) => {
              if (status?.naturalSize) {
                const { width: w, height: h } = status.naturalSize;
                setAspectRatio(clampAspect(w, h));
              }
              setLoading(false);
              onMediaLoaded?.();
            }}
            onError={() => {
              setLoading(false);
              setError(true);
            }}
            shouldPlay={false}
          />
          {!loading && (
            <View style={styles.playButtonOverlay}>
              <View style={styles.playButton}>
                <Play size={32} color="#fff" fill="#fff" />
              </View>
            </View>
          )}
        </View>
      )}
    </TouchableOpacity>
  );
}

const styles = StyleSheet.create({
  container: {
    width: '100%',
    maxWidth: MAX_WIDTH,
    borderRadius: 12,
    overflow: 'hidden',
    backgroundColor: '#0a0a0a',
  },
  media: {
    width: '100%',
    height: '100%',
  },
  videoContainer: {
    width: '100%',
    height: '100%',
    position: 'relative',
  },
  loadingOverlay: {
    position: 'absolute',
    top: 0,
    left: 0,
    right: 0,
    bottom: 0,
    justifyContent: 'center',
    alignItems: 'center',
    backgroundColor: 'rgba(0, 0, 0, 0.3)',
    zIndex: 1,
  },
  playButtonOverlay: {
    position: 'absolute',
    top: 0,
    left: 0,
    right: 0,
    bottom: 0,
    justifyContent: 'center',
    alignItems: 'center',
  },
  playButton: {
    width: 60,
    height: 60,
    borderRadius: 30,
    backgroundColor: 'rgba(0, 0, 0, 0.6)',
    justifyContent: 'center',
    alignItems: 'center',
  },
  errorContainer: {
    width: '100%',
    maxWidth: MAX_WIDTH,
    aspectRatio: 1,
    borderRadius: 12,
    backgroundColor: '#1a1a1a',
    justifyContent: 'center',
    alignItems: 'center',
    padding: 20,
  },
  errorText: {
    color: '#888',
    fontSize: 14,
    textAlign: 'center',
  },
});
