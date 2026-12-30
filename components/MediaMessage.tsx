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

const MAX_HEIGHT = 380;
const MIN_ASPECT = 9 / 16;
const MAX_ASPECT = 16 / 9;

function clampAspect(w: number, h: number): number {
  if (w <= 0 || h <= 0) return 1;
  return Math.min(MAX_ASPECT, Math.max(MIN_ASPECT, w / h));
}

/** Bigger videos are fetched when they are opened, not while scrolling past. */
const PREVIEW_VIDEO_LIMIT = 8 * 1024 * 1024;

interface MediaMessageProps {
  media: Media;
  maxWidth: number;
  onPress?: () => void;
  onLongPress?: () => void;
  onMediaLoaded?: () => void;
}

export function MediaMessage({
  media,
  maxWidth,
  onPress,
  onLongPress,
  onMediaLoaded,
}: MediaMessageProps) {
  const isImage = media.kind === 'image';
  const isBigVideo =
    !isImage &&
    !media.localUri &&
    (media.file?.size ?? 0) > PREVIEW_VIDEO_LIMIT;
  const { uri, failed, retry } = useMedia(media, !isBigVideo);
  const [loading, setLoading] = useState(true);
  const [broken, setBroken] = useState(false);
  const [aspectRatio, setAspectRatio] = useState<number | null>(
    media.width && media.height ? clampAspect(media.width, media.height) : null,
  );
  const containerRef = useRef<View>(null);
  useWebProtect(containerRef);

  // Browsers don't report the size in `onLoad`.
  useEffect(() => {
    if (!isImage || !uri || aspectRatio !== null) return;
    RNImage.getSize(
      uri,
      (w, h) => setAspectRatio(clampAspect(w, h)),
      () => {},
    );
  }, [uri, isImage, aspectRatio]);

  const handleImageLoad = useCallback(
    (e: any) => {
      if (aspectRatio === null) {
        const source = e?.nativeEvent?.source;
        if (source?.width && source?.height) {
          setAspectRatio(clampAspect(source.width, source.height));
        }
      }
      setLoading(false);
      onMediaLoaded?.();
    },
    [aspectRatio, onMediaLoaded],
  );

  // Sized explicitly: a percentage width collapses inside a bubble that shrinks to fit.
  const aspect = aspectRatio ?? 1;
  const width = Math.min(maxWidth, MAX_HEIGHT * aspect);

  if (failed || broken) {
    return (
      <TouchableOpacity
        style={[styles.errorContainer, { width: maxWidth }]}
        accessibilityRole="button"
        onPress={() => {
          setBroken(false);
          retry();
        }}
      >
        <Text style={styles.errorText}>
          Couldn’t load this {isImage ? 'photo' : 'video'}. Tap to try again.
        </Text>
      </TouchableOpacity>
    );
  }

  const playButton = (
    <View style={styles.playButtonOverlay}>
      <View style={styles.playButton}>
        <Play size={32} color="#fff" fill="#fff" />
      </View>
    </View>
  );

  return (
    <TouchableOpacity
      ref={containerRef as any}
      style={[
        styles.container,
        media.sticker && styles.sticker,
        { width, aspectRatio: aspect },
      ]}
      accessibilityRole="imagebutton"
      accessibilityLabel={
        media.sticker ? 'Sticker' : isImage ? 'Open photo' : 'Play video'
      }
      onPress={onPress}
      onLongPress={onLongPress}
      delayLongPress={300}
      activeOpacity={0.9}
    >
      {isBigVideo && (
        <>
          {playButton}
          <Text style={styles.size}>
            {Math.round(media.file!.size / 1048576)} MB
          </Text>
        </>
      )}
      {(isImage ? loading : !uri && !isBigVideo) && (
        <View style={styles.loadingOverlay}>
          <ActivityIndicator size="large" color="#4CAF50" />
        </View>
      )}

      {!uri ? null : isImage ? (
        <RNImage
          source={{ uri: uri }}
          style={styles.media}
          resizeMode={media.sticker ? 'contain' : 'cover'}
          onLoad={handleImageLoad}
          onError={() => {
            setLoading(false);
            setBroken(true);
          }}
        />
      ) : (
        <View style={styles.videoContainer}>
          <Video
            source={{ uri: uri }}
            style={styles.media}
            videoStyle={videoStyle}
            resizeMode={ResizeMode.CONTAIN}
            onReadyForDisplay={(event: any) => {
              // Browsers hand over the video element instead of its size.
              const w = event.naturalSize?.width ?? event.target?.videoWidth;
              const h = event.naturalSize?.height ?? event.target?.videoHeight;
              if (w && h) setAspectRatio(clampAspect(w, h));
            }}
            onLoad={() => {
              setLoading(false);
              onMediaLoaded?.();
            }}
            onError={() => {
              setLoading(false);
              setBroken(true);
            }}
            shouldPlay={false}
          />
          {playButton}
        </View>
      )}
    </TouchableOpacity>
  );
}

const styles = StyleSheet.create({
  container: {
    borderRadius: 14,
    overflow: 'hidden',
    backgroundColor: '#0a0a0a',
  },
  sticker: { backgroundColor: 'transparent', borderRadius: 0 },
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
  size: {
    position: 'absolute',
    left: 10,
    top: 10,
    color: '#fff',
    fontSize: 12,
    fontWeight: '600',
  },
  errorContainer: {
    aspectRatio: 1.6,
    borderRadius: 14,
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
