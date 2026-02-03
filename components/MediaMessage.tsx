import {
  View,
  TouchableOpacity,
  StyleSheet,
  ActivityIndicator,
  Image as RNImage,
  Text,
} from 'react-native';
import { useState, useEffect } from 'react';
import { Video, ResizeMode } from 'expo-av';
import { Play } from 'lucide-react-native';
import { MediaCacheService } from '@/lib/mediaCacheService';

interface MediaMessageProps {
  mediaUrl: string;
  mediaType: 'image' | 'video';
  onPress: () => void;
}

export function MediaMessage({ mediaUrl, mediaType, onPress }: MediaMessageProps) {
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(false);
  const [cachedUrl, setCachedUrl] = useState<string>(mediaUrl);

  useEffect(() => {
    let mounted = true;

    const loadMedia = async () => {
      try {
        setLoading(true);

        const cached = await MediaCacheService.getCachedMedia(mediaUrl);

        if (cached && mounted) {
          setCachedUrl(cached);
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
          }
        }
      } catch (err) {
        console.error('Error loading cached media:', err);
        if (mounted) {
          setCachedUrl(mediaUrl);
        }
      }
    };

    loadMedia();

    return () => {
      mounted = false;
    };
  }, [mediaUrl, mediaType]);

  if (error) {
    return (
      <View style={styles.errorContainer}>
        <Text style={styles.errorText}>Failed to load {mediaType}</Text>
      </View>
    );
  }

  return (
    <TouchableOpacity
      style={styles.container}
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
          onLoadStart={() => setLoading(true)}
          onLoadEnd={() => setLoading(false)}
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
            resizeMode={ResizeMode.COVER}
            onLoadStart={() => setLoading(true)}
            onLoad={() => setLoading(false)}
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
    width: 250,
    height: 250,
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
    width: 250,
    height: 250,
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
