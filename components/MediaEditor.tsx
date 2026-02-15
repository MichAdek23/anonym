import React, { useState, useRef, useEffect } from 'react';
import {
  View,
  StyleSheet,
  Modal,
  Image,
  TouchableOpacity,
  Text,
  Dimensions,
  PanResponder,
  Platform,
  ActivityIndicator,
} from 'react-native';
import { Video, ResizeMode } from 'expo-av';
import { X, Scissors, Type, Check } from 'lucide-react-native';
import { TextOverlay, TextStyle } from './TextOverlay';
import { ImageCropEditor } from './ImageCropEditor';
import ViewShot from 'react-native-view-shot';

const { width: SCREEN_WIDTH, height: SCREEN_HEIGHT } = Dimensions.get('window');

interface MediaEditorProps {
  visible: boolean;
  mediaUri: string;
  mediaType: 'image' | 'video';
  onClose: () => void;
  onSave: (uri: string) => void;
}

interface TextElement {
  id: string;
  text: string;
  style: TextStyle;
  x: number;
  y: number;
}

interface MovableTextProps {
  textElement: TextElement;
  onPositionChange?: (id: string, x: number, y: number) => void;
}

function MovableText({ textElement, onPositionChange }: MovableTextProps) {
  const [position, setPosition] = useState({ x: textElement.x, y: textElement.y });
  const pan = useRef({ x: 0, y: 0 });

  const panResponder = useRef(
    PanResponder.create({
      onStartShouldSetPanResponder: () => true,
      onMoveShouldSetPanResponder: () => true,
      onPanResponderGrant: () => {
        pan.current = { x: position.x, y: position.y };
      },
      onPanResponderMove: (_, gesture) => {
        const newX = pan.current.x + gesture.dx;
        const newY = pan.current.y + gesture.dy;
        setPosition({ x: newX, y: newY });
      },
      onPanResponderRelease: (_, gesture) => {
        const newX = pan.current.x + gesture.dx;
        const newY = pan.current.y + gesture.dy;
        setPosition({ x: newX, y: newY });
        onPositionChange?.(textElement.id, newX, newY);
      },
    })
  ).current;

  return (
    <View
      {...panResponder.panHandlers}
      style={{
        position: 'absolute',
        left: position.x,
        top: position.y,
      }}>
      <Text
        style={{
          color: textElement.style.color,
          backgroundColor: textElement.style.backgroundColor,
          fontSize: textElement.style.fontSize,
          textAlign: textElement.style.align,
          fontWeight: textElement.style.fontWeight,
          padding: 8,
          borderRadius: 4,
        }}>
        {textElement.text}
      </Text>
    </View>
  );
}


export function MediaEditor({
  visible,
  mediaUri,
  mediaType,
  onClose,
  onSave,
}: MediaEditorProps) {
  const [showTextOverlay, setShowTextOverlay] = useState(false);
  const [showCropEditor, setShowCropEditor] = useState(false);
  const [textElements, setTextElements] = useState<TextElement[]>([]);
  const [isCapturing, setIsCapturing] = useState(false);
  const [imageLoaded, setImageLoaded] = useState(false);
  const [currentMediaUri, setCurrentMediaUri] = useState(mediaUri);
  const viewShotRef = useRef<any>(null);
  const videoRef = useRef<any>(null);

  useEffect(() => {
    setImageLoaded(false);
    setTextElements([]);
    setCurrentMediaUri(mediaUri);
  }, [mediaUri]);

  const handleAddText = (text: string, style: TextStyle) => {
    const newText: TextElement = {
      id: Date.now().toString(),
      text,
      style,
      x: SCREEN_WIDTH / 2 - 100,
      y: SCREEN_HEIGHT / 2 - 50,
    };
    setTextElements([...textElements, newText]);
  };

  const handleTextPositionChange = (id: string, x: number, y: number) => {
    setTextElements(prevText =>
      prevText.map(text =>
        text.id === id ? { ...text, x, y } : text
      )
    );
  };

  const handleCropComplete = (croppedUri: string) => {
    setCurrentMediaUri(croppedUri);
    setShowCropEditor(false);
  };

  const handleSave = async () => {
    try {
      setIsCapturing(true);

      if (mediaType === 'video') {
        onSave(currentMediaUri);
        setIsCapturing(false);
        return;
      }

      const hasEdits = textElements.length > 0;

      if (hasEdits && viewShotRef.current) {
        await new Promise(resolve => setTimeout(resolve, 500));

        const uri = await viewShotRef.current.capture({
          format: 'png',
          quality: 1.0,
          result: 'tmpfile',
        });

        setIsCapturing(false);
        onSave(uri);
      } else {
        setIsCapturing(false);
        onSave(currentMediaUri);
      }
    } catch (error) {
      console.error('Error saving media:', error);
      setIsCapturing(false);
      onSave(currentMediaUri);
    }
  };

  return (
    <Modal visible={visible} animationType="slide" transparent={false}>
      <View style={styles.container}>
        <View style={styles.mediaContainer}>
          <ViewShot
            ref={viewShotRef}
            style={{
              width: SCREEN_WIDTH,
              height: SCREEN_HEIGHT,
              backgroundColor: '#000',
            }}
            options={{
              format: 'png',
              quality: 1.0,
            }}
            collapsable={false}
          >
            <View
              style={{
                width: SCREEN_WIDTH,
                height: SCREEN_HEIGHT,
                backgroundColor: '#000',
                position: 'relative',
              }}
            >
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
                />
              )}

              <View
                style={StyleSheet.absoluteFill}
                pointerEvents="box-none"
              >
                {textElements.map((text) => (
                  <MovableText
                    key={text.id}
                    textElement={text}
                    onPositionChange={handleTextPositionChange}
                  />
                ))}
              </View>
            </View>
          </ViewShot>
        </View>

        <View style={styles.header}>
          <TouchableOpacity
            style={styles.closeButton}
            onPress={onClose}
            disabled={isCapturing}>
            <X size={28} color="#fff" />
          </TouchableOpacity>
          <TouchableOpacity
            style={[
              styles.saveButton,
              (isCapturing || (mediaType === 'image' && !imageLoaded)) && styles.saveButtonDisabled
            ]}
            onPress={handleSave}
            disabled={isCapturing || (mediaType === 'image' && !imageLoaded)}>
            <Text style={styles.saveButtonText}>
              {isCapturing ? 'Saving...' : !imageLoaded && mediaType === 'image' ? 'Loading...' : 'Send'}
            </Text>
          </TouchableOpacity>
        </View>

        {isCapturing && (
          <View style={styles.capturingOverlay}>
            <ActivityIndicator size="large" color="#fff" />
            <Text style={styles.capturingText}>Preparing...</Text>
          </View>
        )}

        <View style={styles.toolsContainer}>
          {mediaType === 'image' && (
            <TouchableOpacity
              style={styles.toolButton}
              onPress={() => setShowCropEditor(true)}>
              <Scissors size={24} color="#fff" />
              <Text style={styles.toolButtonText}>Crop</Text>
            </TouchableOpacity>
          )}
          <TouchableOpacity
            style={styles.toolButton}
            onPress={() => setShowTextOverlay(true)}>
            <Type size={24} color="#fff" />
            <Text style={styles.toolButtonText}>Text</Text>
          </TouchableOpacity>
        </View>
      </View>

      <ImageCropEditor
        visible={showCropEditor}
        imageUri={currentMediaUri}
        onCropComplete={handleCropComplete}
        onCancel={() => setShowCropEditor(false)}
      />

      <Modal visible={showTextOverlay} animationType="slide" transparent={false}>
        <TextOverlay onAddText={handleAddText} onClose={() => setShowTextOverlay(false)} />
      </Modal>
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
    left: 0,
    right: 0,
    flexDirection: 'row',
    justifyContent: 'space-between',
    paddingHorizontal: 20,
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
  saveButton: {
    paddingHorizontal: 24,
    paddingVertical: 10,
    backgroundColor: '#4CAF50',
    borderRadius: 22,
    justifyContent: 'center',
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
  },
  saveButtonText: {
    color: '#fff',
    fontSize: 16,
    fontWeight: '600',
  },
  saveButtonDisabled: {
    opacity: 0.5,
  },
  capturingOverlay: {
    ...StyleSheet.absoluteFillObject,
    backgroundColor: 'rgba(0, 0, 0, 0.8)',
    justifyContent: 'center',
    alignItems: 'center',
    zIndex: 100,
  },
  capturingText: {
    color: '#fff',
    fontSize: 16,
    fontWeight: '500',
    marginTop: 16,
  },
  toolsContainer: {
    position: 'absolute',
    bottom: Platform.OS === 'ios' ? 40 : 20,
    left: 0,
    right: 0,
    flexDirection: 'row',
    justifyContent: 'center',
    paddingHorizontal: 20,
    gap: 20,
  },
  toolButton: {
    alignItems: 'center',
    gap: 4,
    padding: 16,
    backgroundColor: 'rgba(0, 0, 0, 0.7)',
    borderRadius: 12,
    minWidth: 80,
  },
  toolButtonText: {
    color: '#fff',
    fontSize: 14,
    fontWeight: '500',
  },
});
