import React, { useState, useEffect, useRef } from 'react';
import {
  View,
  StyleSheet,
  Text,
  TextInput,
  TouchableOpacity,
  Image,
  Dimensions,
  Modal,
  ActivityIndicator,
  Platform,
  Keyboard,
  PanResponder,
} from 'react-native';
import { Video } from 'expo-av';
import * as ImageManipulator from 'expo-image-manipulator';
import { X, Send, Crop, Type, Check } from 'lucide-react-native';
import { BlurView } from 'expo-blur';

const { width: SCREEN_WIDTH, height: SCREEN_HEIGHT } = Dimensions.get('window');

interface MediaPreviewProps {
  visible: boolean;
  uri: string;
  type: 'image' | 'video';
  onSend: (uri: string, caption?: string) => void;
  onCancel: () => void;
}

export function MediaPreview({ visible, uri, type, onSend, onCancel }: MediaPreviewProps) {
  const [caption, setCaption] = useState('');
  const [editedUri, setEditedUri] = useState(uri);
  const [showCaptionInput, setShowCaptionInput] = useState(false);
  const [processing, setProcessing] = useState(false);
  const [initialCompression, setInitialCompression] = useState(false);
  const [keyboardHeight, setKeyboardHeight] = useState(0);
  const [cropMode, setCropMode] = useState(false);
  const [imageDimensions, setImageDimensions] = useState({ width: 0, height: 0 });
  const [cropArea, setCropArea] = useState({ x: 50, y: 100, width: 300, height: 300 });
  const [showCropInstructions, setShowCropInstructions] = useState(true);

  useEffect(() => {
    if (visible && type === 'image' && !initialCompression) {
      compressInitial();
    }
  }, [visible, type]);

  useEffect(() => {
    if (visible && type === 'image') {
      Image.getSize(editedUri, (width, height) => {
        setImageDimensions({ width, height });
        const displayWidth = SCREEN_WIDTH;
        const displayHeight = SCREEN_HEIGHT;
        const imageAspect = width / height;
        const screenAspect = displayWidth / displayHeight;

        let scaledWidth, scaledHeight;
        if (imageAspect > screenAspect) {
          scaledWidth = displayWidth;
          scaledHeight = displayWidth / imageAspect;
        } else {
          scaledHeight = displayHeight;
          scaledWidth = displayHeight * imageAspect;
        }

        const cropWidth = Math.min(scaledWidth * 0.8, displayWidth * 0.85);
        const cropHeight = Math.min(scaledHeight * 0.7, displayHeight * 0.7);
        setCropArea({
          x: (displayWidth - cropWidth) / 2,
          y: (displayHeight - cropHeight) / 2,
          width: cropWidth,
          height: cropHeight,
        });
      });
    }
  }, [visible, editedUri]);

  useEffect(() => {
    const keyboardWillShow = Keyboard.addListener(
      Platform.OS === 'ios' ? 'keyboardWillShow' : 'keyboardDidShow',
      (e) => {
        setKeyboardHeight(e.endCoordinates.height);
      }
    );

    const keyboardWillHide = Keyboard.addListener(
      Platform.OS === 'ios' ? 'keyboardWillHide' : 'keyboardDidHide',
      () => {
        setKeyboardHeight(0);
      }
    );

    return () => {
      keyboardWillShow.remove();
      keyboardWillHide.remove();
    };
  }, []);

  const compressInitial = async () => {
    setProcessing(true);
    setInitialCompression(true);
    try {
      const result = await ImageManipulator.manipulateAsync(
        uri,
        [{ resize: { width: 1280 } }],
        { compress: 0.6, format: ImageManipulator.SaveFormat.JPEG }
      );
      setEditedUri(result.uri);
    } catch (error) {
      console.error('Error compressing image:', error);
      setEditedUri(uri);
    }
    setProcessing(false);
  };

  const startCropMode = () => {
    setCropMode(true);
    setShowCropInstructions(true);
  };

  const applyCrop = async () => {
    if (type !== 'image') return;

    setProcessing(true);
    setCropMode(false);
    setShowCropInstructions(false);

    try {
      const displayWidth = SCREEN_WIDTH;
      const displayHeight = SCREEN_HEIGHT;
      const imageAspect = imageDimensions.width / imageDimensions.height;
      const screenAspect = displayWidth / displayHeight;

      let scaledWidth, scaledHeight, offsetX, offsetY;
      if (imageAspect > screenAspect) {
        scaledWidth = displayWidth;
        scaledHeight = displayWidth / imageAspect;
        offsetX = 0;
        offsetY = (displayHeight - scaledHeight) / 2;
      } else {
        scaledHeight = displayHeight;
        scaledWidth = displayHeight * imageAspect;
        offsetX = (displayWidth - scaledWidth) / 2;
        offsetY = 0;
      }

      const scaleX = imageDimensions.width / scaledWidth;
      const scaleY = imageDimensions.height / scaledHeight;

      const cropX = (cropArea.x - offsetX) * scaleX;
      const cropY = (cropArea.y - offsetY) * scaleY;
      const cropWidth = cropArea.width * scaleX;
      const cropHeight = cropArea.height * scaleY;

      const result = await ImageManipulator.manipulateAsync(
        editedUri,
        [
          {
            crop: {
              originX: Math.max(0, cropX),
              originY: Math.max(0, cropY),
              width: Math.min(cropWidth, imageDimensions.width),
              height: Math.min(cropHeight, imageDimensions.height),
            },
          },
          { resize: { width: 1280 } },
        ],
        { compress: 0.7, format: ImageManipulator.SaveFormat.JPEG }
      );
      setEditedUri(result.uri);
    } catch (error) {
      console.error('Error cropping image:', error);
    }
    setProcessing(false);
  };

  const cancelCrop = () => {
    setCropMode(false);
    setShowCropInstructions(false);
  };

  const dragStartRef = useRef({ x: 0, y: 0 });
  const resizeStartRef = useRef({ x: 0, y: 0, width: 0, height: 0 });

  const centerDragResponder = useRef(
    PanResponder.create({
      onStartShouldSetPanResponder: () => true,
      onMoveShouldSetPanResponder: () => true,
      onPanResponderGrant: () => {
        dragStartRef.current = { x: cropArea.x, y: cropArea.y };
      },
      onPanResponderMove: (_, gestureState) => {
        const newX = dragStartRef.current.x + gestureState.dx;
        const newY = dragStartRef.current.y + gestureState.dy;
        setCropArea((prev) => ({
          ...prev,
          x: Math.max(0, Math.min(SCREEN_WIDTH - prev.width, newX)),
          y: Math.max(0, Math.min(SCREEN_HEIGHT - prev.height, newY)),
        }));
      },
    })
  ).current;

  const createResizePanResponder = (corner: 'topLeft' | 'topRight' | 'bottomLeft' | 'bottomRight' | 'top' | 'bottom' | 'left' | 'right') => {
    return PanResponder.create({
      onStartShouldSetPanResponder: () => true,
      onMoveShouldSetPanResponder: () => true,
      onPanResponderGrant: () => {
        resizeStartRef.current = {
          x: cropArea.x,
          y: cropArea.y,
          width: cropArea.width,
          height: cropArea.height
        };
      },
      onPanResponderMove: (_, gestureState) => {
        const { dx, dy } = gestureState;
        const start = resizeStartRef.current;

        let newX = start.x;
        let newY = start.y;
        let newWidth = start.width;
        let newHeight = start.height;

        switch (corner) {
          case 'topLeft':
            newX = start.x + dx;
            newY = start.y + dy;
            newWidth = start.width - dx;
            newHeight = start.height - dy;
            break;
          case 'topRight':
            newY = start.y + dy;
            newWidth = start.width + dx;
            newHeight = start.height - dy;
            break;
          case 'bottomLeft':
            newX = start.x + dx;
            newWidth = start.width - dx;
            newHeight = start.height + dy;
            break;
          case 'bottomRight':
            newWidth = start.width + dx;
            newHeight = start.height + dy;
            break;
          case 'top':
            newY = start.y + dy;
            newHeight = start.height - dy;
            break;
          case 'bottom':
            newHeight = start.height + dy;
            break;
          case 'left':
            newX = start.x + dx;
            newWidth = start.width - dx;
            break;
          case 'right':
            newWidth = start.width + dx;
            break;
        }

        newX = Math.max(0, Math.min(SCREEN_WIDTH - 80, newX));
        newY = Math.max(0, Math.min(SCREEN_HEIGHT - 80, newY));
        newWidth = Math.max(80, Math.min(SCREEN_WIDTH - newX, newWidth));
        newHeight = Math.max(80, Math.min(SCREEN_HEIGHT - newY, newHeight));

        setCropArea({
          x: newX,
          y: newY,
          width: newWidth,
          height: newHeight,
        });
      },
    });
  };

  const topLeftResize = useRef(createResizePanResponder('topLeft')).current;
  const topRightResize = useRef(createResizePanResponder('topRight')).current;
  const bottomLeftResize = useRef(createResizePanResponder('bottomLeft')).current;
  const bottomRightResize = useRef(createResizePanResponder('bottomRight')).current;
  const topResize = useRef(createResizePanResponder('top')).current;
  const bottomResize = useRef(createResizePanResponder('bottom')).current;
  const leftResize = useRef(createResizePanResponder('left')).current;
  const rightResize = useRef(createResizePanResponder('right')).current;

  const handleSend = () => {
    onSend(editedUri, caption || undefined);
    setCaption('');
    setEditedUri(uri);
    setShowCaptionInput(false);
    setInitialCompression(false);
    setCropMode(false);
  };

  const handleCancel = () => {
    setCaption('');
    setEditedUri(uri);
    setShowCaptionInput(false);
    setInitialCompression(false);
    setCropMode(false);
    onCancel();
  };

  return (
    <Modal visible={visible} animationType="fade" transparent={false}>
      <View style={styles.container}>
        {!cropMode ? (
          <TouchableOpacity
            onPress={handleCancel}
            style={styles.closeButton}
            activeOpacity={0.8}
          >
            <View style={styles.closeButtonCircle}>
              <X size={24} color="#fff" />
            </View>
          </TouchableOpacity>
        ) : (
          <View style={styles.cropHeader}>
            <TouchableOpacity
              onPress={cancelCrop}
              style={styles.cropHeaderButton}
              activeOpacity={0.8}
            >
              <X size={24} color="#fff" />
            </TouchableOpacity>
            <Text style={styles.cropHeaderText}>Adjust Crop Area</Text>
            <TouchableOpacity
              onPress={applyCrop}
              style={styles.cropHeaderButton}
              activeOpacity={0.8}
            >
              <Check size={24} color="#25D366" />
            </TouchableOpacity>
          </View>
        )}

        {processing && (
          <View style={styles.processingOverlay}>
            <ActivityIndicator size="large" color="#fff" />
            <Text style={styles.processingText}>Processing...</Text>
          </View>
        )}

        {type === 'image' ? (
          <Image source={{ uri: editedUri }} style={styles.media} resizeMode="cover" />
        ) : (
          <Video
            source={{ uri: editedUri }}
            style={styles.media}
            useNativeControls
            resizeMode="cover"
            isLooping
          />
        )}

        {cropMode && (
          <View style={styles.cropOverlay}>
            {showCropInstructions && (
              <View style={styles.cropInstructions}>
                <Text style={styles.cropInstructionsText}>
                  Drag center to move • Drag corners or edges to resize
                </Text>
                <TouchableOpacity onPress={() => setShowCropInstructions(false)}>
                  <Text style={styles.cropInstructionsClose}>Got it</Text>
                </TouchableOpacity>
              </View>
            )}

            <View
              style={[
                styles.cropBox,
                {
                  left: cropArea.x,
                  top: cropArea.y,
                  width: cropArea.width,
                  height: cropArea.height,
                },
              ]}
            >
              <View style={styles.cropBoxBorder} />
              <View style={styles.cropGrid}>
                <View style={[styles.gridLine, { left: '33.33%' }]} />
                <View style={[styles.gridLine, { left: '66.66%' }]} />
                <View style={[styles.gridLine, styles.gridLineHorizontal, { top: '33.33%' }]} />
                <View style={[styles.gridLine, styles.gridLineHorizontal, { top: '66.66%' }]} />
              </View>

              <View style={styles.centerDragArea} {...centerDragResponder.panHandlers}>
                <View style={styles.centerDragIcon}>
                  <View style={styles.dragDot} />
                  <View style={styles.dragDot} />
                  <View style={styles.dragDot} />
                  <View style={styles.dragDot} />
                </View>
              </View>

              <View style={[styles.resizeHandle, styles.topLeft]} {...topLeftResize.panHandlers}>
                <View style={styles.resizeHandleInner} />
              </View>
              <View style={[styles.resizeHandle, styles.topRight]} {...topRightResize.panHandlers}>
                <View style={styles.resizeHandleInner} />
              </View>
              <View style={[styles.resizeHandle, styles.bottomLeft]} {...bottomLeftResize.panHandlers}>
                <View style={styles.resizeHandleInner} />
              </View>
              <View style={[styles.resizeHandle, styles.bottomRight]} {...bottomRightResize.panHandlers}>
                <View style={styles.resizeHandleInner} />
              </View>

              <View style={[styles.edgeHandle, styles.topEdge]} {...topResize.panHandlers}>
                <View style={styles.edgeHandleBar} />
              </View>
              <View style={[styles.edgeHandle, styles.bottomEdge]} {...bottomResize.panHandlers}>
                <View style={styles.edgeHandleBar} />
              </View>
              <View style={[styles.edgeHandle, styles.leftEdge]} {...leftResize.panHandlers}>
                <View style={[styles.edgeHandleBar, styles.edgeHandleBarVertical]} />
              </View>
              <View style={[styles.edgeHandle, styles.rightEdge]} {...rightResize.panHandlers}>
                <View style={[styles.edgeHandleBar, styles.edgeHandleBarVertical]} />
              </View>
            </View>
          </View>
        )}

        {!cropMode && (
          <View style={[styles.bottomContainer, keyboardHeight > 0 && { marginBottom: keyboardHeight }]}>
            <BlurView intensity={100} style={styles.blurContainer}>
              {showCaptionInput && (
                <View style={styles.captionInputContainer}>
                  <TextInput
                    style={styles.captionInput}
                    placeholder="Add a caption..."
                    placeholderTextColor="#999"
                    value={caption}
                    onChangeText={setCaption}
                    multiline
                    maxLength={200}
                    autoFocus
                  />
                </View>
              )}

              <View style={styles.controls}>
                <View style={styles.toolButtons}>
                  {type === 'image' && (
                    <TouchableOpacity
                      onPress={startCropMode}
                      style={styles.toolButton}
                      disabled={processing}
                    >
                      <Crop size={22} color="#fff" />
                    </TouchableOpacity>
                  )}

                  <TouchableOpacity
                    onPress={() => setShowCaptionInput(!showCaptionInput)}
                    style={[styles.toolButton, showCaptionInput && styles.toolButtonActive]}
                  >
                    <Type size={22} color="#fff" />
                  </TouchableOpacity>
                </View>

                <TouchableOpacity
                  onPress={handleSend}
                  style={styles.sendButton}
                  disabled={processing}
                >
                  <Send size={24} color="#fff" />
                </TouchableOpacity>
              </View>
            </BlurView>
          </View>
        )}
      </View>
    </Modal>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: '#000',
  },
  closeButton: {
    position: 'absolute',
    top: Platform.OS === 'ios' ? 50 : 20,
    left: 20,
    zIndex: 20,
  },
  closeButtonCircle: {
    width: 44,
    height: 44,
    borderRadius: 22,
    backgroundColor: 'rgba(0, 0, 0, 0.6)',
    justifyContent: 'center',
    alignItems: 'center',
  },
  cropHeader: {
    position: 'absolute',
    top: Platform.OS === 'ios' ? 50 : 20,
    left: 0,
    right: 0,
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    paddingHorizontal: 20,
    zIndex: 20,
  },
  cropHeaderButton: {
    width: 44,
    height: 44,
    borderRadius: 22,
    backgroundColor: 'rgba(0, 0, 0, 0.6)',
    justifyContent: 'center',
    alignItems: 'center',
  },
  cropHeaderText: {
    color: '#fff',
    fontSize: 18,
    fontWeight: '600',
  },
  media: {
    width: SCREEN_WIDTH,
    height: SCREEN_HEIGHT,
  },
  processingOverlay: {
    ...StyleSheet.absoluteFillObject,
    backgroundColor: 'rgba(0,0,0,0.8)',
    justifyContent: 'center',
    alignItems: 'center',
    zIndex: 30,
  },
  processingText: {
    color: '#fff',
    marginTop: 12,
    fontSize: 16,
    fontWeight: '500',
  },
  cropOverlay: {
    ...StyleSheet.absoluteFillObject,
    backgroundColor: 'rgba(0,0,0,0.5)',
  },
  cropInstructions: {
    position: 'absolute',
    bottom: Platform.OS === 'ios' ? 120 : 100,
    left: 20,
    right: 20,
    backgroundColor: 'rgba(0, 0, 0, 0.85)',
    borderRadius: 16,
    padding: 16,
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    zIndex: 10,
  },
  cropInstructionsText: {
    color: '#fff',
    fontSize: 14,
    fontWeight: '500',
    flex: 1,
  },
  cropInstructionsClose: {
    color: '#25D366',
    fontSize: 14,
    fontWeight: '600',
    paddingLeft: 12,
  },
  cropBox: {
    position: 'absolute',
    borderWidth: 2,
    borderColor: '#fff',
  },
  cropBoxBorder: {
    ...StyleSheet.absoluteFillObject,
    borderWidth: 2,
    borderColor: '#fff',
  },
  centerDragArea: {
    position: 'absolute',
    top: '50%',
    left: '50%',
    marginTop: -30,
    marginLeft: -30,
    width: 60,
    height: 60,
    justifyContent: 'center',
    alignItems: 'center',
  },
  centerDragIcon: {
    width: 32,
    height: 32,
    backgroundColor: 'rgba(255, 255, 255, 0.9)',
    borderRadius: 16,
    flexDirection: 'row',
    flexWrap: 'wrap',
    justifyContent: 'center',
    alignItems: 'center',
    padding: 8,
    gap: 4,
  },
  dragDot: {
    width: 5,
    height: 5,
    borderRadius: 2.5,
    backgroundColor: 'rgba(37, 211, 102, 0.8)',
  },
  cropGrid: {
    ...StyleSheet.absoluteFillObject,
  },
  gridLine: {
    position: 'absolute',
    width: 1,
    height: '100%',
    backgroundColor: 'rgba(255,255,255,0.4)',
  },
  gridLineHorizontal: {
    width: '100%',
    height: 1,
    left: 0,
  },
  resizeHandle: {
    position: 'absolute',
    width: 50,
    height: 50,
    justifyContent: 'center',
    alignItems: 'center',
  },
  topLeft: {
    top: -20,
    left: -20,
  },
  topRight: {
    top: -20,
    right: -20,
  },
  bottomLeft: {
    bottom: -20,
    left: -20,
  },
  bottomRight: {
    bottom: -20,
    right: -20,
  },
  resizeHandleInner: {
    width: 24,
    height: 24,
    borderRadius: 12,
    backgroundColor: '#fff',
    borderWidth: 3,
    borderColor: '#25D366',
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.25,
    shadowRadius: 3,
    elevation: 5,
  },
  edgeHandle: {
    position: 'absolute',
    justifyContent: 'center',
    alignItems: 'center',
  },
  topEdge: {
    top: -25,
    left: '50%',
    marginLeft: -40,
    width: 80,
    height: 50,
  },
  bottomEdge: {
    bottom: -25,
    left: '50%',
    marginLeft: -40,
    width: 80,
    height: 50,
  },
  leftEdge: {
    left: -25,
    top: '50%',
    marginTop: -40,
    width: 50,
    height: 80,
  },
  rightEdge: {
    right: -25,
    top: '50%',
    marginTop: -40,
    width: 50,
    height: 80,
  },
  edgeHandleBar: {
    width: 50,
    height: 5,
    borderRadius: 2.5,
    backgroundColor: '#fff',
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 1 },
    shadowOpacity: 0.25,
    shadowRadius: 2,
    elevation: 3,
  },
  edgeHandleBarVertical: {
    width: 5,
    height: 50,
  },
  bottomContainer: {
    position: 'absolute',
    bottom: 0,
    left: 0,
    right: 0,
  },
  blurContainer: {
    overflow: 'hidden',
  },
  captionInputContainer: {
    paddingHorizontal: 20,
    paddingTop: 16,
    paddingBottom: 12,
  },
  captionInput: {
    backgroundColor: 'rgba(255,255,255,0.15)',
    borderRadius: 20,
    paddingHorizontal: 16,
    paddingVertical: 12,
    color: '#fff',
    fontSize: 16,
    maxHeight: 100,
  },
  controls: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    paddingHorizontal: 20,
    paddingTop: 16,
    paddingBottom: Platform.OS === 'ios' ? 34 : 20,
  },
  toolButtons: {
    flexDirection: 'row',
    gap: 12,
  },
  toolButton: {
    width: 50,
    height: 50,
    borderRadius: 25,
    backgroundColor: 'rgba(255,255,255,0.2)',
    justifyContent: 'center',
    alignItems: 'center',
  },
  toolButtonActive: {
    backgroundColor: 'rgba(255,255,255,0.35)',
  },
  sendButton: {
    width: 60,
    height: 60,
    borderRadius: 30,
    backgroundColor: '#25D366',
    justifyContent: 'center',
    alignItems: 'center',
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.3,
    shadowRadius: 4,
    elevation: 5,
  },
});
