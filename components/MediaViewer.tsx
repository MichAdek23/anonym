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
import { useState, useEffect, useRef } from 'react';
import { Video, ResizeMode } from 'expo-av';
import { X, ChevronLeft, ChevronRight } from 'lucide-react-native';
import { MediaCacheService } from '@/lib/mediaCacheService';
import * as ScreenCapture from 'expo-screen-capture';
import { GestureDetector, Gesture } from 'react-native-gesture-handler';
import Animated, {
  useSharedValue,
  useAnimatedStyle,
  withSpring,
  withTiming,
  runOnJS,
} from 'react-native-reanimated';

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
    <View style={styles.mediaContainer}>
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

  const translateY = useSharedValue(0);
  const scale = useSharedValue(1);
  const opacity = useSharedValue(1);
  const controlsOpacity = useSharedValue(1);

  useEffect(() => {
    if (visible) {
      translateY.value = 0;
      scale.value = 1;
      opacity.value = 1;
      controlsOpacity.value = 1;
    }
  }, [visible]);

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

  const goToPrevious = () => {
    if (currentIndex > 0) {
      const newIndex = currentIndex - 1;
      flatListRef.current?.scrollToIndex({ index: newIndex, animated: true });
      setCurrentIndex(newIndex);
    }
  };

  const goToNext = () => {
    if (currentIndex < mediaList.length - 1) {
      const newIndex = currentIndex + 1;
      flatListRef.current?.scrollToIndex({ index: newIndex, animated: true });
      setCurrentIndex(newIndex);
    }
  };

  const handleScroll = (event: any) => {
    const offsetX = event.nativeEvent.contentOffset.x;
    const index = Math.round(offsetX / width);
    if (index !== currentIndex && index >= 0 && index < mediaList.length) {
      setCurrentIndex(index);
    }
  };

  const panGesture = Gesture.Pan()
    .onUpdate((event) => {
      if (event.translationY > 0) {
        translateY.value = event.translationY;
        const progress = Math.min(event.translationY / 300, 1);
        scale.value = 1 - progress * 0.2;
        opacity.value = 1 - progress * 0.5;
        controlsOpacity.value = 1 - progress * 2;
      }
    })
    .onEnd((event) => {
      if (event.translationY > 150) {
        translateY.value = withTiming(height, { duration: 200 });
        opacity.value = withTiming(0, { duration: 200 });
        runOnJS(onClose)();
      } else {
        translateY.value = withSpring(0);
        scale.value = withSpring(1);
        opacity.value = withSpring(1);
        controlsOpacity.value = withSpring(1);
      }
    });

  const animatedStyle = useAnimatedStyle(() => ({
    transform: [{ translateY: translateY.value }, { scale: scale.value }],
  }));

  const animatedBackgroundStyle = useAnimatedStyle(() => ({
    opacity: opacity.value,
  }));

  const animatedControlsStyle = useAnimatedStyle(() => ({
    opacity: controlsOpacity.value,
  }));

  return (
    <Modal visible={visible} transparent animationType="fade" onRequestClose={onClose}>
      <Animated.View style={[styles.container, animatedBackgroundStyle]}>
        <Animated.View style={animatedControlsStyle}>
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

          {mediaList.length > 1 && currentIndex > 0 && (
            <TouchableOpacity style={styles.navButtonLeft} onPress={goToPrevious}>
              <View style={styles.navButtonCircle}>
                <ChevronLeft size={32} color="#fff" />
              </View>
            </TouchableOpacity>
          )}

          {mediaList.length > 1 && currentIndex < mediaList.length - 1 && (
            <TouchableOpacity style={styles.navButtonRight} onPress={goToNext}>
              <View style={styles.navButtonCircle}>
                <ChevronRight size={32} color="#fff" />
              </View>
            </TouchableOpacity>
          )}
        </Animated.View>

        <GestureDetector gesture={panGesture}>
          <Animated.View style={[{ flex: 1 }, animatedStyle]}>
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
          </Animated.View>
        </GestureDetector>
      </Animated.View>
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
  navButtonLeft: {
    position: 'absolute',
    left: 20,
    top: '50%',
    marginTop: -25,
    zIndex: 10,
  },
  navButtonRight: {
    position: 'absolute',
    right: 20,
    top: '50%',
    marginTop: -25,
    zIndex: 10,
  },
  navButtonCircle: {
    width: 50,
    height: 50,
    borderRadius: 25,
    backgroundColor: 'rgba(0, 0, 0, 0.6)',
    justifyContent: 'center',
    alignItems: 'center',
  },
});
