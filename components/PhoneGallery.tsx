import React, { useState, useEffect } from 'react';
import {
  View,
  Text,
  StyleSheet,
  Modal,
  TouchableOpacity,
  FlatList,
  Image,
  Dimensions,
  ActivityIndicator,
  Platform,
} from 'react-native';
import { X, Video as VideoIcon, Camera } from 'lucide-react-native';
import { BlurView } from 'expo-blur';
import { Toast } from '@/lib/toast';
import * as MediaLibrary from 'expo-media-library';
import * as ImagePicker from 'expo-image-picker';
import { PermissionsService } from '@/lib/permissionsService';

const { width: SCREEN_WIDTH } = Dimensions.get('window');
const ITEM_SIZE = SCREEN_WIDTH / 3;
const PAGE_SIZE = 50;

interface PhoneGalleryProps {
  visible: boolean;
  onClose: () => void;
  onImageSelect: (uri: string) => void;
  onVideoSelect: (uri: string) => void;
  onOpenCamera: () => void;
}

interface MediaItem {
  id: string;
  uri: string;
  mediaType: 'photo' | 'video' | 'camera';
  duration?: number;
}

export function PhoneGallery({
  visible,
  onClose,
  onImageSelect,
  onVideoSelect,
  onOpenCamera,
}: PhoneGalleryProps) {
  const [permissionGranted, setPermissionGranted] = useState(false);
  const [mediaItems, setMediaItems] = useState<MediaItem[]>([]);
  const [loading, setLoading] = useState(true);
  const [hasMore, setHasMore] = useState(true);
  const [endCursor, setEndCursor] = useState<string | undefined>(undefined);
  const [useImagePicker, setUseImagePicker] = useState(
    Platform.OS === 'web' || !PermissionsService.isMediaLibraryAvailable()
  );

  useEffect(() => {
    if (visible) {
      const shouldFallback = Platform.OS === 'web' || !PermissionsService.isMediaLibraryAvailable();
      if (shouldFallback && !useImagePicker) {
        setUseImagePicker(true);
        return;
      }
      if (useImagePicker) {
        openFallbackPicker();
      } else {
        loadMedia();
      }
    }
  }, [visible, useImagePicker]);

  const openFallbackPicker = async () => {
    try {
      const result = await ImagePicker.launchImageLibraryAsync({
        mediaTypes: ImagePicker.MediaTypeOptions.All,
        quality: 1,
      });
      if (!result.canceled && result.assets.length > 0) {
        const asset = result.assets[0];
        if (asset.type === 'video') {
          onVideoSelect(asset.uri);
        } else {
          onImageSelect(asset.uri);
        }
      }
    } catch (error) {
      console.error('Image picker error:', error);
    }
    onClose();
  };

  const ensurePermission = async (): Promise<boolean> => {
    try {
      const current = await MediaLibrary.getPermissionsAsync(false, ['photo', 'video']);
      if (current.granted) {
        setPermissionGranted(true);
        return true;
      }
      const result = await MediaLibrary.requestPermissionsAsync(false, ['photo', 'video']);
      setPermissionGranted(result.granted);
      return result.granted;
    } catch (error) {
      console.error('Permission error:', error);
      setUseImagePicker(true);
      return false;
    }
  };

  const loadMedia = async (loadMore = false) => {
    if (!permissionGranted) {
      const granted = await ensurePermission();
      if (!granted) {
        if (useImagePicker) return;
        Toast.show(
          'Permission Required',
          'Please grant media library access to select photos and videos.'
        );
        onClose();
        return;
      }
    }

    try {
      if (!loadMore) {
        setLoading(true);
        setMediaItems([]);
        setEndCursor(undefined);
        setHasMore(true);
      }

      const media = await MediaLibrary.getAssetsAsync({
        first: PAGE_SIZE,
        after: loadMore ? endCursor : undefined,
        mediaType: [MediaLibrary.MediaType.photo, MediaLibrary.MediaType.video],
        sortBy: MediaLibrary.SortBy.creationTime,
      });

      const items: MediaItem[] = media.assets.map((asset) => ({
        id: asset.id,
        uri: asset.uri,
        mediaType: asset.mediaType === MediaLibrary.MediaType.video ? 'video' : 'photo',
        duration: asset.duration,
      }));

      if (loadMore) {
        setMediaItems((prev) => [...prev, ...items]);
      } else {
        setMediaItems(items);
      }

      setEndCursor(media.endCursor);
      setHasMore(media.hasNextPage);
      setLoading(false);
    } catch (error) {
      console.error('Error loading media:', error);
      setLoading(false);
      setUseImagePicker(true);
    }
  };

  const handleMediaPress = (item: MediaItem) => {
    if (item.mediaType === 'photo') {
      onImageSelect(item.uri);
    } else {
      onVideoSelect(item.uri);
    }
    onClose();
  };

  const formatDuration = (seconds?: number) => {
    if (!seconds) return '';
    const mins = Math.floor(seconds / 60);
    const secs = Math.floor(seconds % 60);
    return `${mins}:${secs.toString().padStart(2, '0')}`;
  };

  const galleryData: MediaItem[] = [
    { id: 'camera-button', uri: '', mediaType: 'camera' },
    ...mediaItems,
  ];

  const renderMediaItem = ({ item }: { item: MediaItem }) => {
    if (item.mediaType === 'camera') {
      return (
        <TouchableOpacity
          style={styles.cameraButton}
          onPress={() => {
            onClose();
            onOpenCamera();
          }}
          activeOpacity={0.8}>
          <Camera size={40} color="#fff" />
          <Text style={styles.cameraText}>Camera</Text>
        </TouchableOpacity>
      );
    }

    return (
      <TouchableOpacity
        style={styles.mediaItem}
        onPress={() => handleMediaPress(item)}
        activeOpacity={0.8}>
        <Image source={{ uri: item.uri }} style={styles.mediaImage} resizeMode="cover" />
        {item.mediaType === 'video' && (
          <View style={styles.videoOverlay}>
            <VideoIcon size={24} color="#fff" />
            {item.duration && (
              <Text style={styles.durationText}>{formatDuration(item.duration)}</Text>
            )}
          </View>
        )}
      </TouchableOpacity>
    );
  };

  const handleLoadMore = () => {
    if (!loading && hasMore) {
      loadMedia(true);
    }
  };

  if (useImagePicker) {
    return null;
  }

  return (
    <Modal visible={visible} animationType="slide" transparent={false}>
      <View style={styles.container}>
        <View style={[styles.header, Platform.OS === 'web' && { backgroundColor: 'rgba(10,10,10,0.95)' }]}>
          {Platform.OS !== 'web' ? (
            <BlurView intensity={95} tint="dark" style={StyleSheet.absoluteFill} />
          ) : null}
          <Text style={styles.headerTitle}>Gallery</Text>
          <TouchableOpacity style={styles.closeButton} onPress={onClose}>
            <X size={28} color="#fff" />
          </TouchableOpacity>
        </View>

        {loading && mediaItems.length === 0 ? (
          <View style={styles.loadingContainer}>
            <ActivityIndicator size="large" color="#4CAF50" />
            <Text style={styles.loadingText}>Loading gallery...</Text>
          </View>
        ) : (
          <FlatList
            data={galleryData}
            renderItem={renderMediaItem}
            keyExtractor={(item) => item.id}
            numColumns={3}
            contentContainerStyle={styles.listContent}
            showsVerticalScrollIndicator={false}
            onEndReached={handleLoadMore}
            onEndReachedThreshold={0.5}
            ListFooterComponent={
              loading && hasMore ? (
                <View style={styles.footerLoading}>
                  <ActivityIndicator size="small" color="#4CAF50" />
                </View>
              ) : null
            }
          />
        )}
      </View>
    </Modal>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: '#0a0a0a',
  },
  header: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    paddingTop: 50,
    paddingHorizontal: 16,
    paddingBottom: 16,
    borderBottomWidth: 1,
    borderBottomColor: 'rgba(255, 255, 255, 0.1)',
  },
  headerTitle: {
    color: '#fff',
    fontSize: 20,
    fontWeight: '600',
  },
  closeButton: {
    width: 44,
    height: 44,
    justifyContent: 'center',
    alignItems: 'center',
    borderRadius: 22,
    backgroundColor: 'rgba(255, 255, 255, 0.1)',
  },
  loadingContainer: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
    gap: 16,
  },
  loadingText: {
    color: '#888',
    fontSize: 16,
  },
  listContent: {
    padding: 0,
  },
  cameraButton: {
    width: ITEM_SIZE,
    height: ITEM_SIZE,
    justifyContent: 'center',
    alignItems: 'center',
    backgroundColor: '#1a1a1a',
    gap: 8,
  },
  cameraText: {
    color: '#fff',
    fontSize: 14,
    fontWeight: '500',
  },
  mediaItem: {
    width: ITEM_SIZE,
    height: ITEM_SIZE,
    backgroundColor: '#1a1a1a',
  },
  mediaImage: {
    width: '100%',
    height: '100%',
  },
  videoOverlay: {
    position: 'absolute',
    top: 0,
    left: 0,
    right: 0,
    bottom: 0,
    justifyContent: 'center',
    alignItems: 'center',
    backgroundColor: 'rgba(0, 0, 0, 0.2)',
  },
  durationText: {
    position: 'absolute',
    bottom: 8,
    right: 8,
    color: '#fff',
    fontSize: 12,
    fontWeight: '600',
    textShadowColor: 'rgba(0, 0, 0, 0.75)',
    textShadowOffset: { width: 0, height: 1 },
    textShadowRadius: 3,
  },
  footerLoading: {
    paddingVertical: 20,
    alignItems: 'center',
  },
});
