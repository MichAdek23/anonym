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
  KeyboardAvoidingView,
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
      const result = await ImageManipulator.manipulateAsync(
        editedUri,
        [{ resize: { width: 1280 } }],
        { compress: 0.6, format: ImageManipulator.SaveFormat.JPEG }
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
      <KeyboardAvoidingView
        behavior={Platform.OS === 'ios' ? 'padding' : 'height'}
        style={styles.container}
        keyboardVerticalOffset={0}>
        <View style={styles.header}>
          <TouchableOpacity onPress={handleCancel} style={styles.headerButton}>
            <X size={28} color="#fff" />
          </TouchableOpacity>
        </View>

        <View style={styles.mediaContainer}>
          {processing && (
            <View style={styles.processingOverlay}>
              <ActivityIndicator size="large" color="#fff" />
              <Text style={styles.processingText}>Optimizing media...</Text>
            </View>
          )}

          {type === 'image' ? (
            <Image source={{ uri: editedUri }} style={styles.media} resizeMode="contain" />
          ) : (
            <Video
              source={{ uri: editedUri }}
              style={styles.media}
              useNativeControls
              resizeMode="contain"
              isLooping
            />
          )}
        </View>

        <View style={[styles.bottomContainer, keyboardHeight > 0 && { marginBottom: Platform.OS === 'ios' ? 0 : keyboardHeight }]}>
          <BlurView intensity={80} style={styles.blurContainer}>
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
                    <Crop size={24} color="#fff" />
                  </TouchableOpacity>
                )}

                <TouchableOpacity
                  onPress={() => setShowCaptionInput(!showCaptionInput)}
                  style={[styles.toolButton, showCaptionInput && styles.toolButtonActive]}
                >
                  <Type size={24} color="#fff" />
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
      </KeyboardAvoidingView>
    </Modal>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: '#000',
  },
  header: {
    paddingTop: Platform.OS === 'ios' ? 50 : 20,
    paddingHorizontal: 16,
    paddingBottom: 16,
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
  },
  headerButton: {
    padding: 8,
  },
  mediaContainer: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
  },
  media: {
    width: SCREEN_WIDTH,
    height: SCREEN_HEIGHT * 0.7,
  },
  processingOverlay: {
    ...StyleSheet.absoluteFillObject,
    backgroundColor: 'rgba(0,0,0,0.7)',
    justifyContent: 'center',
    alignItems: 'center',
    zIndex: 10,
  },
  processingText: {
    color: '#fff',
    marginTop: 12,
    fontSize: 16,
  },
  bottomContainer: {
    position: 'absolute',
    bottom: 0,
    left: 0,
    right: 0,
  },
  blurContainer: {
    overflow: 'hidden',
    borderTopLeftRadius: 20,
    borderTopRightRadius: 20,
  },
  captionInputContainer: {
    paddingHorizontal: 20,
    paddingTop: 20,
    paddingBottom: 12,
  },
  captionInput: {
    backgroundColor: 'rgba(255,255,255,0.1)',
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
    paddingVertical: 20,
    paddingBottom: Platform.OS === 'ios' ? 34 : 20,
  },
  toolButtons: {
    flexDirection: 'row',
    gap: 16,
  },
  toolButton: {
    width: 48,
    height: 48,
    borderRadius: 24,
    backgroundColor: 'rgba(255,255,255,0.2)',
    justifyContent: 'center',
    alignItems: 'center',
  },
  toolButtonActive: {
    backgroundColor: 'rgba(255,255,255,0.4)',
  },
  sendButton: {
    width: 56,
    height: 56,
    borderRadius: 28,
    backgroundColor: '#25D366',
    justifyContent: 'center',
    alignItems: 'center',
  },
});
