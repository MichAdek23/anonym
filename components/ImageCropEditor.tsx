import React, { useState, useRef } from 'react';
import {
  View,
  StyleSheet,
  Dimensions,
  TouchableOpacity,
  Text,
  Modal,
  Platform,
} from 'react-native';
import * as ImageManipulator from 'expo-image-manipulator';
import { X, Check, ZoomIn, ZoomOut, RotateCw } from 'lucide-react-native';
import { GestureDetector, Gesture } from 'react-native-gesture-handler';
import Animated, {
  useSharedValue,
  useAnimatedStyle,
  withSpring,
  withTiming,
} from 'react-native-reanimated';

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
  const [rotation, setRotation] = useState(0);

  const scale = useSharedValue(1);
  const savedScale = useSharedValue(1);
  const translateX = useSharedValue(0);
  const translateY = useSharedValue(0);
  const savedTranslateX = useSharedValue(0);
  const savedTranslateY = useSharedValue(0);

  const initialScale = useRef(1);

  const onImageLoad = (event: any) => {
    const { width, height } = event.nativeEvent;
    setImageSize({ width, height });

    const imageAspect = width / height;
    const cropAspect = 1;

    let calcScale = 1;
    if (imageAspect > cropAspect) {
      calcScale = CROP_AREA_SIZE / height;
    } else {
      calcScale = CROP_AREA_SIZE / width;
    }

    initialScale.current = calcScale;
    scale.value = calcScale;
    savedScale.value = calcScale;
  };

  const pinchGesture = Gesture.Pinch()
    .onUpdate((e) => {
      scale.value = savedScale.value * e.scale;
    })
    .onEnd(() => {
      savedScale.value = scale.value;
    });

  const panGesture = Gesture.Pan()
    .onUpdate((e) => {
      translateX.value = savedTranslateX.value + e.translationX;
      translateY.value = savedTranslateY.value + e.translationY;
    })
    .onEnd(() => {
      savedTranslateX.value = translateX.value;
      savedTranslateY.value = translateY.value;
    });

  const composed = Gesture.Simultaneous(pinchGesture, panGesture);

  const handleZoomIn = () => {
    scale.value = withSpring(Math.min(scale.value * 1.2, 5));
    savedScale.value = scale.value;
  };

  const handleZoomOut = () => {
    scale.value = withSpring(Math.max(scale.value * 0.8, initialScale.current));
    savedScale.value = scale.value;
  };

  const handleRotate = () => {
    setRotation((prev) => (prev + 90) % 360);
  };

  const handleReset = () => {
    scale.value = withSpring(initialScale.current);
    savedScale.value = initialScale.current;
    translateX.value = withSpring(0);
    translateY.value = withSpring(0);
    savedTranslateX.value = 0;
    savedTranslateY.value = 0;
    setRotation(0);
  };

  const handleCrop = async () => {
    setProcessing(true);

    try {
      const cropAreaX = (SCREEN_WIDTH - CROP_AREA_SIZE) / 2;
      const cropAreaY = (SCREEN_HEIGHT - CROP_AREA_SIZE) / 2;

      const currentScale = scale.value;
      const displayWidth = imageSize.width * currentScale;
      const displayHeight = imageSize.height * currentScale;

      const imageLeft = SCREEN_WIDTH / 2 - displayWidth / 2 + translateX.value;
      const imageTop = SCREEN_HEIGHT / 2 - displayHeight / 2 + translateY.value;

      const cropX = (cropAreaX - imageLeft) / currentScale;
      const cropY = (cropAreaY - imageTop) / currentScale;
      const cropWidth = CROP_AREA_SIZE / currentScale;
      const cropHeight = CROP_AREA_SIZE / currentScale;

      const actions: any[] = [];

      if (rotation !== 0) {
        actions.push({ rotate: rotation });
      }

      actions.push({
        crop: {
          originX: Math.max(0, cropX),
          originY: Math.max(0, cropY),
          width: Math.min(cropWidth, imageSize.width - Math.max(0, cropX)),
          height: Math.min(cropHeight, imageSize.height - Math.max(0, cropY)),
        },
      });

      actions.push({ resize: { width: 1080 } });

      const result = await ImageManipulator.manipulateAsync(
        imageUri,
        actions,
        { compress: 0.8, format: ImageManipulator.SaveFormat.JPEG }
      );

      onCropComplete(result.uri);
    } catch (error) {
      console.error('Error cropping image:', error);
    } finally {
      setProcessing(false);
    }
  };

  const animatedStyle = useAnimatedStyle(() => ({
    transform: [
      { translateX: translateX.value },
      { translateY: translateY.value },
      { scale: scale.value },
      { rotate: `${rotation}deg` },
    ],
  }));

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
          <View style={styles.imageWrapper}>
            <Animated.Image
              source={{ uri: imageUri }}
              style={[
                styles.image,
                animatedStyle,
              ]}
              onLoad={onImageLoad}
              resizeMode="contain"
            />
          </View>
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

        <View style={styles.controls}>
          <TouchableOpacity onPress={handleZoomOut} style={styles.controlButton}>
            <ZoomOut size={24} color="#fff" />
          </TouchableOpacity>
          <TouchableOpacity onPress={handleZoomIn} style={styles.controlButton}>
            <ZoomIn size={24} color="#fff" />
          </TouchableOpacity>
          <TouchableOpacity onPress={handleRotate} style={styles.controlButton}>
            <RotateCw size={24} color="#fff" />
          </TouchableOpacity>
          <TouchableOpacity onPress={handleReset} style={styles.controlButton}>
            <Text style={styles.resetText}>Reset</Text>
          </TouchableOpacity>
        </View>

        <View style={styles.instructions}>
          <Text style={styles.instructionsText}>
            Drag to move • Pinch to zoom • Use buttons for controls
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
    justifyContent: 'center',
    alignItems: 'center',
  },
  image: {
    width: SCREEN_WIDTH,
    height: SCREEN_HEIGHT,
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
  controls: {
    position: 'absolute',
    bottom: Platform.OS === 'ios' ? 120 : 100,
    alignSelf: 'center',
    flexDirection: 'row',
    gap: 16,
    paddingHorizontal: 20,
    paddingVertical: 12,
    backgroundColor: 'rgba(0, 0, 0, 0.8)',
    borderRadius: 30,
  },
  controlButton: {
    width: 44,
    height: 44,
    justifyContent: 'center',
    alignItems: 'center',
    backgroundColor: 'rgba(255, 255, 255, 0.1)',
    borderRadius: 22,
  },
  resetText: {
    color: '#fff',
    fontSize: 14,
    fontWeight: '600',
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
