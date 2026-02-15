import React, { useState, useRef, useEffect } from 'react';
import {
  View,
  StyleSheet,
  Modal,
  Image,
  TouchableOpacity,
  Text,
  Dimensions,
  Platform,
  ActivityIndicator,
  TextInput,
  KeyboardAvoidingView,
} from 'react-native';
import { Video, ResizeMode } from 'expo-av';
import { X, Scissors, Send } from 'lucide-react-native';
import { ImageCropEditor } from './ImageCropEditor';
import { VideoTrimmer } from './VideoTrimmer';
import ViewShot from 'react-native-view-shot';

const { width: SCREEN_WIDTH, height: SCREEN_HEIGHT } = Dimensions.get('window');

interface MediaEditorProps {
  visible: boolean;
  mediaUri: string;
  mediaType: 'image' | 'video';
  onClose: () => void;
  onSave: (uri: string, caption: string) => void;
}



export function MediaEditor({
  visible,
  mediaUri,
  mediaType,
  onClose,
  onSave,
}: MediaEditorProps) {
  const [showCropEditor, setShowCropEditor] = useState(false);
  const [showTrimmer, setShowTrimmer] = useState(false);
  const [caption, setCaption] = useState('');
  const [imageLoaded, setImageLoaded] = useState(false);
  const [currentMediaUri, setCurrentMediaUri] = useState(mediaUri);
  const [videoDuration, setVideoDuration] = useState(0);
  const [trimRange, setTrimRange] = useState({ start: 0, end: 0 });
  const videoRef = useRef<any>(null);

  useEffect(() => {
    setImageLoaded(false);
    setCurrentMediaUri(mediaUri);
    setCaption('');
    setShowTrimmer(false);
  }, [mediaUri]);

  const handleCropComplete = (croppedUri: string) => {
    setCurrentMediaUri(croppedUri);
    setShowCropEditor(false);
  };

  const handleSend = () => {
    onSave(currentMediaUri, caption);
  };

  return (
    <Modal visible={visible} animationType="slide" transparent={false}>
      <KeyboardAvoidingView
        style={styles.container}
        behavior={Platform.OS === 'ios' ? 'padding' : 'height'}
      >
        <View style={styles.mediaContainer}>
          {mediaType === 'image' ? (
            <Image
              source={{ uri: currentMediaUri }}
              style={styles.media}
              resizeMode="contain"
              onLoad={() => setImageLoaded(true)}
              onError={(error) => {
                console.error('Image load error:', error);
                setImageLoaded(true);
              }}
            />
          ) : (
            <Video
              ref={videoRef}
              source={{ uri: currentMediaUri }}
              style={styles.media}
              resizeMode={ResizeMode.CONTAIN}
              shouldPlay={false}
              isLooping
              onLoad={(status) => {
                if (status.isLoaded && status.durationMillis) {
                  setVideoDuration(status.durationMillis / 1000);
                  setTrimRange({ start: 0, end: status.durationMillis / 1000 });
                }
              }}
            />
          )}
        </View>

        <View style={styles.header}>
          <TouchableOpacity
            style={styles.closeButton}
            onPress={onClose}>
            <X size={28} color="#fff" />
          </TouchableOpacity>
        </View>

        {showTrimmer && mediaType === 'video' && (
          <View style={styles.trimmerContainer}>
            <VideoTrimmer
              duration={videoDuration}
              onTrimChange={(start, end) => setTrimRange({ start, end })}
            />
          </View>
        )}

        <View style={styles.bottomBar}>
          {mediaType === 'image' && (
            <TouchableOpacity
              style={styles.toolButton}
              onPress={() => setShowCropEditor(true)}>
              <Scissors size={24} color="#fff" />
            </TouchableOpacity>
          )}
          {mediaType === 'video' && (
            <TouchableOpacity
              style={styles.toolButton}
              onPress={() => setShowTrimmer(!showTrimmer)}>
              <Scissors size={24} color="#fff" />
            </TouchableOpacity>
          )}

          <TextInput
            style={styles.textInput}
            placeholder="Add a caption..."
            placeholderTextColor="#888"
            value={caption}
            onChangeText={setCaption}
            multiline
            maxLength={500}
          />

          <TouchableOpacity
            style={[
              styles.sendButton,
              (mediaType === 'image' && !imageLoaded) && styles.sendButtonDisabled
            ]}
            onPress={handleSend}
            disabled={mediaType === 'image' && !imageLoaded}>
            <Send size={24} color="#fff" />
          </TouchableOpacity>
        </View>
      </KeyboardAvoidingView>

      <ImageCropEditor
        visible={showCropEditor}
        imageUri={currentMediaUri}
        onCropComplete={handleCropComplete}
        onCancel={() => setShowCropEditor(false)}
      />
    </Modal>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: '#000',
  },
  mediaContainer: {
    flex: 1,
    position: 'relative',
  },
  media: {
    width: SCREEN_WIDTH,
    height: SCREEN_HEIGHT,
  },
  header: {
    position: 'absolute',
    top: Platform.OS === 'ios' ? 50 : 20,
    left: 20,
    zIndex: 10,
  },
  closeButton: {
    width: 44,
    height: 44,
    justifyContent: 'center',
    alignItems: 'center',
    backgroundColor: 'rgba(0, 0, 0, 0.5)',
    borderRadius: 22,
  },
  trimmerContainer: {
    position: 'absolute',
    bottom: 120,
    left: 0,
    right: 0,
    backgroundColor: 'rgba(0, 0, 0, 0.8)',
  },
  bottomBar: {
    position: 'absolute',
    bottom: 0,
    left: 0,
    right: 0,
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: 16,
    paddingVertical: 12,
    paddingBottom: Platform.OS === 'ios' ? 34 : 12,
    backgroundColor: 'rgba(0, 0, 0, 0.9)',
    gap: 12,
  },
  toolButton: {
    width: 44,
    height: 44,
    justifyContent: 'center',
    alignItems: 'center',
    backgroundColor: 'rgba(255, 255, 255, 0.1)',
    borderRadius: 22,
  },
  textInput: {
    flex: 1,
    backgroundColor: 'rgba(255, 255, 255, 0.1)',
    borderRadius: 22,
    paddingHorizontal: 16,
    paddingVertical: 10,
    color: '#fff',
    fontSize: 16,
    maxHeight: 100,
  },
  sendButton: {
    width: 44,
    height: 44,
    justifyContent: 'center',
    alignItems: 'center',
    backgroundColor: '#25D366',
    borderRadius: 22,
  },
  sendButtonDisabled: {
    opacity: 0.5,
  },
});
