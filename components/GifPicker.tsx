import {
  View,
  Text,
  TouchableOpacity,
  StyleSheet,
  Modal,
  TextInput,
  FlatList,
  Image,
  ActivityIndicator,
  Dimensions,
  ScrollView,
} from 'react-native';
import { useState, useEffect } from 'react';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { Search, X, Clock } from 'lucide-react-native';
import { gifCacheService } from '@/lib/gifCacheService';

interface GifPickerProps {
  visible: boolean;
  onClose: () => void;
  onSelectGif: (gifUrl: string) => void;
}

interface GiphyGif {
  id: string;
  images: {
    fixed_height: {
      url: string;
      width: string;
      height: string;
    };
    downsized: {
      url: string;
    };
  };
}

type ContentType = 'gifs' | 'stickers';

const SUPABASE_URL = process.env.EXPO_PUBLIC_SUPABASE_URL;
const SUPABASE_ANON_KEY = process.env.EXPO_PUBLIC_SUPABASE_ANON_KEY;
const { width } = Dimensions.get('window');
const COLUMN_COUNT = 2;
const IMAGE_SIZE = (width - 80) / COLUMN_COUNT;

export function GifPicker({
  visible,
  onClose,
  onSelectGif,
}: GifPickerProps) {
  const insets = useSafeAreaInsets();
  const [gifs, setGifs] = useState<GiphyGif[]>([]);
  const [loading, setLoading] = useState(false);
  const [searchQuery, setSearchQuery] = useState('');
  const [contentType, setContentType] = useState<ContentType>('gifs');
  const [recentGifs, setRecentGifs] = useState<
    Array<{ id: string; localPath: string; type: 'gif' | 'sticker' }>
  >([]);

  useEffect(() => {
    if (visible) {
      loadRecentGifs();
      fetchTrending();
    }
  }, [visible, contentType]);

  const loadRecentGifs = async () => {
    try {
      const cached = await gifCacheService.getAllCachedGifs();
      setRecentGifs(cached.slice(0, 20));
    } catch (error) {
      console.error('Error loading recent GIFs:', error);
    }
  };

  const fetchTrending = async () => {
    if (!SUPABASE_URL || !SUPABASE_ANON_KEY) {
      console.error('Supabase configuration not found');
      return;
    }

    setLoading(true);
    try {
      const endpoint =
        contentType === 'gifs' ? 'gifs/trending' : 'stickers/trending';

      const url = `${SUPABASE_URL}/functions/v1/giphy-proxy?endpoint=${encodeURIComponent(
        endpoint
      )}&limit=50&rating=g`;

      const response = await fetch(url, {
        headers: {
          Authorization: `Bearer ${SUPABASE_ANON_KEY}`,
        },
      });
      const data = await response.json();
      setGifs(data.data || []);
    } catch (error) {
      console.error('Error fetching content:', error);
    } finally {
      setLoading(false);
    }
  };

  const searchContent = async (query: string) => {
    if (!SUPABASE_URL || !SUPABASE_ANON_KEY) {
      console.error('Supabase configuration not found');
      return;
    }

    if (!query.trim()) {
      fetchTrending();
      return;
    }

    setLoading(true);
    try {
      const endpoint =
        contentType === 'gifs' ? 'gifs/search' : 'stickers/search';

      const url = `${SUPABASE_URL}/functions/v1/giphy-proxy?endpoint=${encodeURIComponent(
        endpoint
      )}&q=${encodeURIComponent(query)}&limit=50&rating=g`;

      const response = await fetch(url, {
        headers: {
          Authorization: `Bearer ${SUPABASE_ANON_KEY}`,
        },
      });
      const data = await response.json();
      setGifs(data.data || []);
    } catch (error) {
      console.error('Error searching content:', error);
    } finally {
      setLoading(false);
    }
  };

  const handleSearch = (text: string) => {
    setSearchQuery(text);
    if (text.length > 2 || text.length === 0) {
      searchContent(text);
    }
  };

  const handleSelect = async (gif: GiphyGif) => {
    try {
      const url = gif.images.downsized.url;
      const localPath = await gifCacheService.cacheGif(
        gif.id,
        url,
        contentType === 'stickers' ? 'sticker' : 'gif'
      );

      onSelectGif(localPath);
      onClose();
      await loadRecentGifs();
    } catch (error) {
      console.error('Error caching GIF:', error);
      onSelectGif(gif.images.downsized.url);
      onClose();
    }
  };

  const handleSelectRecent = (localPath: string) => {
    onSelectGif(localPath);
    onClose();
  };

  const maxHeight = Dimensions.get('window').height - insets.top - 40;

  return (
    <Modal
      visible={visible}
      transparent
      animationType="slide"
      onRequestClose={onClose}>
      <View style={styles.overlay}>
        <TouchableOpacity
          style={styles.overlayDismiss}
          activeOpacity={1}
          onPress={onClose}
        />
        <View style={[styles.container, { maxHeight }]}>
          <View style={styles.header}>
              <Text style={styles.title}>
                {contentType === 'gifs' ? 'Choose a GIF' : 'Choose a Sticker'}
              </Text>
              <TouchableOpacity onPress={onClose} style={styles.closeButton}>
                <X size={24} color="#fff" />
              </TouchableOpacity>
            </View>

            <View style={styles.tabContainer}>
              <TouchableOpacity
                style={[
                  styles.tab,
                  contentType === 'gifs' && styles.activeTab,
                ]}
                onPress={() => setContentType('gifs')}>
                <Text
                  style={[
                    styles.tabText,
                    contentType === 'gifs' && styles.activeTabText,
                  ]}>
                  GIFs
                </Text>
              </TouchableOpacity>
              <TouchableOpacity
                style={[
                  styles.tab,
                  contentType === 'stickers' && styles.activeTab,
                ]}
                onPress={() => setContentType('stickers')}>
                <Text
                  style={[
                    styles.tabText,
                    contentType === 'stickers' && styles.activeTabText,
                  ]}>
                  Stickers
                </Text>
              </TouchableOpacity>
            </View>

            <View style={styles.searchContainer}>
              <Search size={20} color="#888" style={styles.searchIcon} />
              <TextInput
                style={styles.searchInput}
                placeholder={`Search ${contentType}...`}
                placeholderTextColor="#888"
                value={searchQuery}
                onChangeText={handleSearch}
                autoCapitalize="none"
                returnKeyType="search"
              />
            </View>

            {(!SUPABASE_URL || !SUPABASE_ANON_KEY) ? (
              <View style={styles.errorContainer}>
                <Text style={styles.errorText}>Configuration error</Text>
                <Text style={styles.errorSubtext}>
                  Supabase configuration not found
                </Text>
              </View>
            ) : (
              <ScrollView
                showsVerticalScrollIndicator={false}
                style={{ maxHeight: maxHeight - 200 }}
                contentContainerStyle={styles.scrollContent}>
                {recentGifs.length > 0 && !searchQuery && (
                  <View style={styles.recentSection}>
                    <View style={styles.recentHeader}>
                      <Clock size={16} color="#888" />
                      <Text style={styles.recentTitle}>Recently Used</Text>
                    </View>
                    <ScrollView
                      horizontal
                      showsHorizontalScrollIndicator={false}
                      contentContainerStyle={styles.recentList}>
                      {recentGifs.map((item) => (
                        <TouchableOpacity
                          key={item.id}
                          style={styles.recentItem}
                          onPress={() => handleSelectRecent(item.localPath)}>
                          <Image
                            source={{ uri: item.localPath }}
                            style={styles.recentImage}
                            resizeMode="cover"
                          />
                        </TouchableOpacity>
                      ))}
                    </ScrollView>
                  </View>
                )}

                {loading ? (
                  <View style={styles.loadingContainer}>
                    <ActivityIndicator size="large" color="#007AFF" />
                  </View>
                ) : (
                  <View style={styles.gridContainer}>
                    {gifs.map((item) => (
                      <TouchableOpacity
                        key={item.id}
                        style={styles.gifItem}
                        onPress={() => handleSelect(item)}>
                        <Image
                          source={{ uri: item.images.fixed_height.url }}
                          style={styles.gifImage}
                          resizeMode="cover"
                        />
                      </TouchableOpacity>
                    ))}
                  </View>
                )}
              </ScrollView>
            )}
        </View>
      </View>
    </Modal>
  );
}

const styles = StyleSheet.create({
  overlay: {
    flex: 1,
    backgroundColor: 'rgba(0, 0, 0, 0.7)',
    justifyContent: 'flex-end',
  },
  overlayDismiss: {
    flex: 1,
  },
  container: {
    backgroundColor: '#1a1a1a',
    borderTopLeftRadius: 20,
    borderTopRightRadius: 20,
    overflow: 'hidden',
  },
  header: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    padding: 20,
    borderBottomWidth: 1,
    borderBottomColor: '#333',
  },
  title: {
    fontSize: 18,
    fontWeight: '600',
    color: '#fff',
  },
  closeButton: {
    padding: 8,
  },
  tabContainer: {
    flexDirection: 'row',
    paddingHorizontal: 16,
    paddingTop: 16,
    gap: 8,
  },
  tab: {
    flex: 1,
    paddingVertical: 10,
    paddingHorizontal: 16,
    borderRadius: 8,
    backgroundColor: '#2a2a2a',
    alignItems: 'center',
  },
  activeTab: {
    backgroundColor: '#007AFF',
  },
  tabText: {
    fontSize: 14,
    fontWeight: '600',
    color: '#888',
  },
  activeTabText: {
    color: '#fff',
  },
  searchContainer: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: '#2a2a2a',
    margin: 16,
    paddingHorizontal: 16,
    borderRadius: 12,
    height: 48,
  },
  searchIcon: {
    marginRight: 8,
  },
  searchInput: {
    flex: 1,
    color: '#fff',
    fontSize: 16,
  },
  scrollContent: {
    paddingBottom: 40,
  },
  recentSection: {
    paddingHorizontal: 16,
    marginBottom: 16,
  },
  recentHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    marginBottom: 12,
  },
  recentTitle: {
    fontSize: 14,
    fontWeight: '600',
    color: '#888',
  },
  recentList: {
    gap: 8,
  },
  recentItem: {
    width: 80,
    height: 80,
    borderRadius: 8,
    overflow: 'hidden',
    backgroundColor: '#2a2a2a',
  },
  recentImage: {
    width: '100%',
    height: '100%',
  },
  gridContainer: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    paddingHorizontal: 12,
  },
  gifItem: {
    width: IMAGE_SIZE,
    height: IMAGE_SIZE,
    margin: 4,
    borderRadius: 8,
    overflow: 'hidden',
    backgroundColor: '#2a2a2a',
  },
  gifImage: {
    width: '100%',
    height: '100%',
  },
  loadingContainer: {
    padding: 40,
    alignItems: 'center',
    justifyContent: 'center',
  },
  errorContainer: {
    padding: 40,
    alignItems: 'center',
  },
  errorText: {
    fontSize: 16,
    color: '#ff4444',
    fontWeight: '600',
    marginBottom: 8,
    textAlign: 'center',
  },
  errorSubtext: {
    fontSize: 14,
    color: '#888',
    textAlign: 'center',
  },
});
