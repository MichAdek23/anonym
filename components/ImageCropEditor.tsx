import React, { useState, useRef } from 'react';
import {
  View,
  StyleSheet,
  Dimensions,
  TouchableOpacity,
  Text,
  Modal,
  Platform,
  PanResponder,
  Animated,
} from 'react-native';
import * as ImageManipulator from 'expo-image-manipulator';
import { X, Check } from 'lucide-react-native';

const { width: SCREEN_WIDTH, height: SCREEN_HEIGHT } = Dimensions.get('window');
const CROP_AREA_SIZE = SCREEN_WIDTH - 40;

interface ImageCropEditorProps {
  visible: boolean;
  imageUri: string;
  onCropComplete: (croppedUri: string) => void;
  onCancel: () => void;
}

export function ImageCropEditor({
  visible,
  imageUri,
  onCropComplete,
  onCancel,
}: ImageCropEditorProps) {
  const [imageSize, setImageSize] = useState({ width: 0, height: 0 });
  const [processing, setProcessing] = useState(false);

  const scale = useRef(new Animated.Value(1)).current;
  const translateX = useRef(new Animated.Value(0)).current;
  const translateY = useRef(new Animated.Value(0)).current;

  const lastScale = useRef(1);
  const lastTranslateX = useRef(0);
  const lastTranslateY = useRef(0);

  const distance = useRef(0);
  const initialDistance = useRef(0);

  const onImageLoad = (event: any) => {
    const { width, height } = event.nativeEvent.source;
    setImageSize({ width, height });

    const imageAspect = width / height;
    const cropAspect = 1;

    let initialScale = 1;
    if (imageAspect > cropAspect) {
      initialScale = CROP_AREA_SIZE / height;
    } else {
      initialScale = CROP_AREA_SIZE / width;
    }

    scale.setValue(initialScale);
    lastScale.current = initialScale;
  };

  const getDistance = (touches: any[]) => {
    const [touch1, touch2] = touches;
    const dx = touch1.pageX - touch2.pageX;
    const dy = touch1.pageY - touch2.pageY;
    return Math.sqrt(dx * dx + dy * dy);
  };

  const panResponder = useRef(
    PanResponder.create({
      onStartShouldSetPanResponder: () => true,
      onMoveShouldSetPanResponder: () => true,
      onPanResponderGrant: (event) => {
        if (event.nativeEvent.touches.length === 2) {
          const touches = event.nativeEvent.touches;
          initialDistance.current = getDistance(touches);
          distance.current = initialDistance.current;
        }
      },
      onPanResponderMove: (event, gestureState) => {
        if (event.nativeEvent.touches.length === 2) {
          const touches = event.nativeEvent.touches;
          const currentDistance = getDistance(touches);
          const scaleFactor = currentDistance / initialDistance.current;

          const newScale = lastScale.current * scaleFactor;
          scale.setValue(newScale);
        } else if (event.nativeEvent.touches.length === 1) {
          const newX = lastTranslateX.current + gestureState.dx;
          const newY = lastTranslateY.current + gestureState.dy;
          translateX.setValue(newX);
          translateY.setValue(newY);
        }
      },
      onPanResponderRelease: (event, gestureState) => {
        if (event.nativeEvent.touches.length === 0) {
          scale.flattenOffset();
          translateX.flattenOffset();
          translateY.flattenOffset();

          lastScale.current = (scale as any)._value;
          lastTranslateX.current = (translateX as any)._value;
          lastTranslateY.current = (translateY as any)._value;
        }
      },
    })
  ).current;

  const handleCrop = async () => {
    setProcessing(true);

    try {
      const cropAreaX = (SCREEN_WIDTH - CROP_AREA_SIZE) / 2;
      const cropAreaY = (SCREEN_HEIGHT - CROP_AREA_SIZE) / 2;

      const currentScale = lastScale.current;
      const displayWidth = imageSize.width * currentScale;
      const displayHeight = imageSize.height * currentScale;

      const imageLeft = SCREEN_WIDTH / 2 - displayWidth / 2 + lastTranslateX.current;
      const imageTop = SCREEN_HEIGHT / 2 - displayHeight / 2 + lastTranslateY.current;

      const cropX = (cropAreaX - imageLeft) / currentScale;
      const cropY = (cropAreaY - imageTop) / currentScale;
      const cropWidth = CROP_AREA_SIZE / currentScale;
      const cropHeight = CROP_AREA_SIZE / currentScale;

      const result = await ImageManipulator.manipulateAsync(
        imageUri,
        [
          {
            crop: {
              originX: Math.max(0, cropX),
              originY: Math.max(0, cropY),
              width: Math.min(cropWidth, imageSize.width - Math.max(0, cropX)),
              height: Math.min(cropHeight, imageSize.height - Math.max(0, cropY)),
            },
          },
          { resize: { width: 1080 } },
        ],
        { compress: 0.8, format: ImageManipulator.SaveFormat.JPEG }
      );

      onCropComplete(result.uri);
    } catch (error) {
      console.error('Error cropping image:', error);
    } finally {
      setProcessing(false);
    }
  };

  const animatedStyle = {
    transform: [
      { translateX },
      { translateY },
      { scale },
    ],
  };

  return (
    <Modal visible={visible} animationType="fade" transparent={false}>
      <View style={styles.container}>
        <View style={styles.header}>
          <TouchableOpacity onPress={onCancel} style={styles.headerButton}>
            <X size={24} color="#fff" />
          </TouchableOpacity>
          <Text style={styles.headerTitle}>Crop Image</Text>
          <TouchableOpacity
            onPress={handleCrop}
            style={styles.headerButton}
            disabled={processing}
          >
            <Check size={24} color={processing ? '#666' : '#25D366'} />
          </TouchableOpacity>
        </View>

        <View style={styles.imageWrapper} {...panResponder.panHandlers}>
          <Animated.View style={[styles.imageContainer, animatedStyle]}>
            <Animated.Image
              source={{ uri: imageUri }}
              style={[
                styles.image,
                {
                  width: imageSize.width,
                  height: imageSize.height,
                },
              ]}
              onLoad={onImageLoad}
              resizeMode="contain"
            />
          </Animated.View>
        </View>

        <View style={styles.cropOverlay} pointerEvents="none">
          <View style={styles.dimOverlay}>
            <View style={styles.dimTop} />
            <View style={styles.dimMiddle}>
              <View style={styles.dimSide} />
              <View style={styles.cropArea} />
              <View style={styles.dimSide} />
            </View>
            <View style={styles.dimBottom} />
          </View>

          <View style={styles.cropBorder} />
        </View>

        <View style={styles.instructions}>
          <Text style={styles.instructionsText}>
            Pinch to zoom, drag to reposition
          </Text>
        </View>
      </View>
    </Modal>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: '#000',
  },
  header: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    paddingTop: Platform.OS === 'ios' ? 50 : 20,
    paddingHorizontal: 20,
    paddingBottom: 16,
    zIndex: 10,
  },
  headerButton: {
    width: 40,
    height: 40,
    justifyContent: 'center',
    alignItems: 'center',
  },
  headerTitle: {
    color: '#fff',
    fontSize: 18,
    fontWeight: '600',
  },
  imageWrapper: {
    flex: 1,
  },
  imageContainer: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
  },
  image: {
    maxWidth: SCREEN_WIDTH * 2,
    maxHeight: SCREEN_HEIGHT * 2,
  },
  cropOverlay: {
    ...StyleSheet.absoluteFillObject,
    justifyContent: 'center',
    alignItems: 'center',
  },
  dimOverlay: {
    ...StyleSheet.absoluteFillObject,
  },
  dimTop: {
    flex: 1,
    backgroundColor: 'rgba(0, 0, 0, 0.6)',
  },
  dimMiddle: {
    flexDirection: 'row',
    height: CROP_AREA_SIZE,
  },
  dimSide: {
    flex: 1,
    backgroundColor: 'rgba(0, 0, 0, 0.6)',
  },
  dimBottom: {
    flex: 1,
    backgroundColor: 'rgba(0, 0, 0, 0.6)',
  },
  cropArea: {
    width: CROP_AREA_SIZE,
    height: CROP_AREA_SIZE,
  },
  cropBorder: {
    position: 'absolute',
    width: CROP_AREA_SIZE,
    height: CROP_AREA_SIZE,
    borderWidth: 2,
    borderColor: '#fff',
    borderRadius: 8,
  },
  instructions: {
    position: 'absolute',
    bottom: Platform.OS === 'ios' ? 50 : 30,
    alignSelf: 'center',
    paddingHorizontal: 20,
    paddingVertical: 12,
    backgroundColor: 'rgba(0, 0, 0, 0.7)',
    borderRadius: 20,
  },
  instructionsText: {
    color: '#fff',
    fontSize: 14,
  },
});
