import React, { useState, useEffect } from 'react';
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
} from 'react-native';
import { Video } from 'expo-av';
import * as ImageManipulator from 'expo-image-manipulator';
import { X, Send, Crop, Type } from 'lucide-react-native';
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

  useEffect(() => {
    if (visible && type === 'image' && !initialCompression) {
      compressInitial();
    }
  }, [visible, type]);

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

  const handleCrop = async () => {
    if (type !== 'image') return;

    setProcessing(true);
    try {
      const { width, height } = await new Promise<{ width: number; height: number }>((resolve) => {
        Image.getSize(editedUri, (w, h) => resolve({ width: w, height: h }));
      });

      const aspectRatio = width / height;
      const targetAspect = 1;

      let cropWidth = width;
      let cropHeight = height;
      let originX = 0;
      let originY = 0;

      if (aspectRatio > targetAspect) {
        cropWidth = height * targetAspect;
        originX = (width - cropWidth) / 2;
      } else {
        cropHeight = width / targetAspect;
        originY = (height - cropHeight) / 2;
      }

      const result = await ImageManipulator.manipulateAsync(
        editedUri,
        [
          {
            crop: {
              originX,
              originY,
              width: cropWidth,
              height: cropHeight,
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

  const handleSend = () => {
    onSend(editedUri, caption || undefined);
    setCaption('');
    setEditedUri(uri);
    setShowCaptionInput(false);
    setInitialCompression(false);
  };

  const handleCancel = () => {
    setCaption('');
    setEditedUri(uri);
    setShowCaptionInput(false);
    setInitialCompression(false);
    onCancel();
  };

  return (
    <Modal visible={visible} animationType="fade" transparent={false}>
      <View style={styles.container}>
        <TouchableOpacity
          onPress={handleCancel}
          style={styles.closeButton}
          activeOpacity={0.8}
        >
          <View style={styles.closeButtonCircle}>
            <X size={24} color="#fff" />
          </View>
        </TouchableOpacity>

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
                    onPress={handleCrop}
                    style={styles.toolButton}
                    disabled={processing}
                  >
                    <Crop size={22} color="#fff" />
                    <Text style={styles.toolButtonText}>1:1</Text>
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
  media: {
    width: SCREEN_WIDTH,
    height: SCREEN_HEIGHT,
  },
  processingOverlay: {
    ...StyleSheet.absoluteFillObject,
    backgroundColor: 'rgba(0,0,0,0.8)',
    justifyContent: 'center',
    alignItems: 'center',
    zIndex: 10,
  },
  processingText: {
    color: '#fff',
    marginTop: 12,
    fontSize: 16,
    fontWeight: '500',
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
  toolButtonText: {
    color: '#fff',
    fontSize: 10,
    fontWeight: '600',
    marginTop: 2,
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
