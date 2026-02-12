import React, { useState } from 'react';
import {
  View,
  StyleSheet,
  Dimensions,
  TouchableOpacity,
  Text,
  Modal,
  Platform,
} from 'react-native';
import { GestureDetector, Gesture } from 'react-native-gesture-handler';
import Animated, {
  useSharedValue,
  useAnimatedStyle,
  withSpring,
  runOnJS,
} from 'react-native-reanimated';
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

  const scale = useSharedValue(1);
  const savedScale = useSharedValue(1);
  const translateX = useSharedValue(0);
  const translateY = useSharedValue(0);
  const savedTranslateX = useSharedValue(0);
  const savedTranslateY = useSharedValue(0);

  const onImageLoad = (event: any) => {
    const { width, height } = event.nativeEvent.source;
    setImageSize({ width, height });

    const imageAspect = width / height;
    const cropAspect = 1;

    if (imageAspect > cropAspect) {
      const initialScale = CROP_AREA_SIZE / height;
      scale.value = initialScale;
      savedScale.value = initialScale;
    } else {
      const initialScale = CROP_AREA_SIZE / width;
      scale.value = initialScale;
      savedScale.value = initialScale;
    }
  };

  const pinchGesture = Gesture.Pinch()
    .onUpdate((event) => {
      scale.value = savedScale.value * event.scale;
    })
    .onEnd(() => {
      savedScale.value = scale.value;
    });

  const panGesture = Gesture.Pan()
    .onUpdate((event) => {
      translateX.value = savedTranslateX.value + event.translationX;
      translateY.value = savedTranslateY.value + event.translationY;
    })
    .onEnd(() => {
      savedTranslateX.value = translateX.value;
      savedTranslateY.value = translateY.value;
    });

  const composed = Gesture.Simultaneous(pinchGesture, panGesture);

  const animatedStyle = useAnimatedStyle(() => ({
    transform: [
      { translateX: translateX.value },
      { translateY: translateY.value },
      { scale: scale.value },
    ],
  }));

  const handleCrop = async () => {
    setProcessing(true);

    try {
      const cropAreaX = (SCREEN_WIDTH - CROP_AREA_SIZE) / 2;
      const cropAreaY = (SCREEN_HEIGHT - CROP_AREA_SIZE) / 2;

      const displayWidth = imageSize.width * scale.value;
      const displayHeight = imageSize.height * scale.value;

      const imageLeft = SCREEN_WIDTH / 2 - displayWidth / 2 + translateX.value;
      const imageTop = SCREEN_HEIGHT / 2 - displayHeight / 2 + translateY.value;

      const cropX = (cropAreaX - imageLeft) / scale.value;
      const cropY = (cropAreaY - imageTop) / scale.value;
      const cropWidth = CROP_AREA_SIZE / scale.value;
      const cropHeight = CROP_AREA_SIZE / scale.value;

      const result = await ImageManipulator.manipulateAsync(
        imageUri,
        [
          {
            crop: {
              originX: Math.max(0, cropX),
              originY: Math.max(0, cropY),
              width: Math.min(cropWidth, imageSize.width - cropX),
              height: Math.min(cropHeight, imageSize.height - cropY),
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

        <GestureDetector gesture={composed}>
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
        </GestureDetector>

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
          <Text style={styles.instructionsText}>Pinch to zoom, drag to reposition</Text>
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
