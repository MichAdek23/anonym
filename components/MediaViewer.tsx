import {
  View,
  Modal,
  TouchableOpacity,
  StyleSheet,
  Dimensions,
  ActivityIndicator,
  Image as RNImage,
  Platform,
} from 'react-native';
import { useState, useEffect } from 'react';
import { Video, ResizeMode } from 'expo-av';
import { X } from 'lucide-react-native';
import { MediaCacheService } from '@/lib/mediaCacheService';
import * as ScreenCapture from 'expo-screen-capture';

const { width, height } = Dimensions.get('window');

interface MediaViewerProps {
  visible: boolean;
  mediaUrl: string;
  mediaType: 'image' | 'video';
  onClose: () => void;
}

export function MediaViewer({
  visible,
  mediaUrl,
  mediaType,
  onClose,
}: MediaViewerProps) {
  const [loading, setLoading] = useState(true);
  const [cachedUrl, setCachedUrl] = useState<string>(mediaUrl);

  useEffect(() => {
    let mounted = true;

    const loadMedia = async () => {
      if (!visible || !mediaUrl) return;

      try {
        setLoading(true);

        const cached = await MediaCacheService.getMediaUrl(mediaUrl);

        if (cached && mounted) {
          setCachedUrl(cached);
        }
      } catch (err) {
        console.error('Error loading cached media in viewer:', err);
        if (mounted) {
          setCachedUrl(mediaUrl);
        }
      }
    };

    loadMedia();

    return () => {
      mounted = false;
    };
  }, [visible, mediaUrl]);

  useEffect(() => {
    if (visible && Platform.OS !== 'web') {
      ScreenCapture.preventScreenCaptureAsync().catch(() => {
        console.log('Screenshot prevention not available');
      });
    }

    return () => {
      if (visible && Platform.OS !== 'web') {
        ScreenCapture.allowScreenCaptureAsync().catch(() => {});
      }
    };
  }, [visible]);

  return (
    <Modal visible={visible} transparent animationType="fade" onRequestClose={onClose}>
      <View style={styles.container}>
        <TouchableOpacity style={styles.closeButton} onPress={onClose}>
          <View style={styles.closeButtonCircle}>
            <X size={24} color="#fff" />
          </View>
        </TouchableOpacity>

        {loading && (
          <View style={styles.loadingContainer}>
            <ActivityIndicator size="large" color="#4CAF50" />
          </View>
        )}

        {mediaType === 'image' ? (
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
            shouldPlay
          />
        )}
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
