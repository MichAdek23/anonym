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
} from 'react-native';
import { X, Video as VideoIcon } from 'lucide-react-native';
import { Message } from '@/types/database';
import { BlurView } from 'expo-blur';

const { width: SCREEN_WIDTH } = Dimensions.get('window');
const ITEM_SIZE = (SCREEN_WIDTH - 32) / 3;

interface ChatMediaGalleryProps {
  visible: boolean;
  onClose: () => void;
  roomId: string;
  messages: Message[];
  onImageSelect: (uri: string) => void;
  onVideoSelect: (uri: string) => void;
}

export function ChatMediaGallery({
  visible,
  onClose,
  roomId,
  messages,
  onImageSelect,
  onVideoSelect,
}: ChatMediaGalleryProps) {
  const [mediaItems, setMediaItems] = useState<Array<{ uri: string; type: 'image' | 'video'; id: string }>>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    if (visible) {
      loadMedia();
    }
  }, [visible, messages]);

  const loadMedia = () => {
    setLoading(true);
    const media: Array<{ uri: string; type: 'image' | 'video'; id: string }> = [];

    messages.forEach((message) => {
      if (message.media_url && message.media_type) {
        if (message.media_type === 'image' || message.media_type === 'video') {
          media.push({
            uri: message.media_url,
            type: message.media_type,
            id: message.id,
          });
        }
      }
    });

    media.reverse();
    setMediaItems(media);
    setLoading(false);
  };

  const handleMediaPress = (item: { uri: string; type: 'image' | 'video'; id: string }) => {
    if (item.type === 'image') {
      onImageSelect(item.uri);
    } else {
      onVideoSelect(item.uri);
    }
    onClose();
  };

  const renderMediaItem = ({ item }: { item: { uri: string; type: 'image' | 'video'; id: string } }) => {
    return (
      <TouchableOpacity
        style={styles.mediaItem}
        onPress={() => handleMediaPress(item)}
        activeOpacity={0.8}>
        <Image source={{ uri: item.uri }} style={styles.mediaImage} resizeMode="cover" />
        {item.type === 'video' && (
          <View style={styles.videoOverlay}>
            <VideoIcon size={32} color="#fff" />
          </View>
        )}
      </TouchableOpacity>
    );
  };

  return (
    <Modal visible={visible} animationType="slide" transparent={false}>
      <View style={styles.container}>
        <BlurView intensity={95} tint="dark" style={styles.header}>
          <Text style={styles.headerTitle}>Select Media</Text>
          <TouchableOpacity style={styles.closeButton} onPress={onClose}>
            <X size={28} color="#fff" />
          </TouchableOpacity>
        </BlurView>

        {loading ? (
          <View style={styles.loadingContainer}>
            <ActivityIndicator size="large" color="#4CAF50" />
            <Text style={styles.loadingText}>Loading media...</Text>
          </View>
        ) : mediaItems.length === 0 ? (
          <View style={styles.emptyContainer}>
            <VideoIcon size={64} color="#666" />
            <Text style={styles.emptyText}>No media in this chat yet</Text>
            <Text style={styles.emptySubtext}>Share photos and videos to see them here</Text>
          </View>
        ) : (
          <FlatList
            data={mediaItems}
            renderItem={renderMediaItem}
            keyExtractor={(item) => item.id}
            numColumns={3}
            contentContainerStyle={styles.listContent}
            showsVerticalScrollIndicator={false}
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
  emptyContainer: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
    padding: 40,
    gap: 12,
  },
  emptyText: {
    color: '#fff',
    fontSize: 18,
    fontWeight: '600',
    textAlign: 'center',
  },
  emptySubtext: {
    color: '#888',
    fontSize: 14,
    textAlign: 'center',
  },
  listContent: {
    padding: 8,
  },
  mediaItem: {
    width: ITEM_SIZE,
    height: ITEM_SIZE,
    margin: 4,
    borderRadius: 8,
    overflow: 'hidden',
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
    backgroundColor: 'rgba(0, 0, 0, 0.3)',
  },
});
