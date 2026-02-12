import React, { useState, useRef } from 'react';
import {
  View,
  StyleSheet,
  Modal,
  Image,
  TouchableOpacity,
  Text,
  Dimensions,
  PanResponder,
  Animated,
  Platform,
} from 'react-native';
import { Video, ResizeMode } from 'expo-av';
import { X, Scissors, Type, Smile, Pencil } from 'lucide-react-native';
import { VideoTrimmer } from './VideoTrimmer';
import { MediaStickerPicker } from './MediaStickerPicker';
import { TextOverlay, TextStyle } from './TextOverlay';
import { DrawingCanvas } from './DrawingCanvas';
import ViewShot from 'react-native-view-shot';
import * as FileSystem from 'expo-file-system';
import * as ImageManipulator from 'expo-image-manipulator';

const { width: SCREEN_WIDTH, height: SCREEN_HEIGHT } = Dimensions.get('window');

interface MediaEditorProps {
  visible: boolean;
  mediaUri: string;
  mediaType: 'image' | 'video';
  onClose: () => void;
  onSave: (uri: string) => void;
}

interface Sticker {
  id: string;
  emoji: string;
  x: number;
  y: number;
  scale: number;
  rotation: number;
}

interface TextElement {
  id: string;
  text: string;
  style: TextStyle;
  x: number;
  y: number;
}

interface DrawingLayer {
  id: string;
  strokes: any[];
}

interface MovableStickerProps {
  sticker: Sticker;
}

function MovableSticker({ sticker }: MovableStickerProps) {
  const position = useRef(new Animated.ValueXY({ x: sticker.x, y: sticker.y })).current;
  const scale = useRef(new Animated.Value(1)).current;

  const panResponder = useRef(
    PanResponder.create({
      onStartShouldSetPanResponder: () => true,
      onMoveShouldSetPanResponder: () => true,
      onPanResponderMove: Animated.event(
        [null, { dx: position.x, dy: position.y }],
        { useNativeDriver: false }
      ),
      onPanResponderRelease: () => {
        position.flattenOffset();
      },
    })
  ).current;

  return (
    <Animated.View
      {...panResponder.panHandlers}
      style={[
        {
          position: 'absolute' as const,
        },
        {
          transform: [
            { translateX: position.x },
            { translateY: position.y },
            { scale },
          ],
        },
      ]}>
      <Text style={{ fontSize: 60 }}>{sticker.emoji}</Text>
    </Animated.View>
  );
}

interface MovableTextProps {
  textElement: TextElement;
}

function MovableText({ textElement }: MovableTextProps) {
  const position = useRef(
    new Animated.ValueXY({ x: textElement.x, y: textElement.y })
  ).current;

  const panResponder = useRef(
    PanResponder.create({
      onStartShouldSetPanResponder: () => true,
      onMoveShouldSetPanResponder: () => true,
      onPanResponderMove: Animated.event(
        [null, { dx: position.x, dy: position.y }],
        { useNativeDriver: false }
      ),
      onPanResponderRelease: () => {
        position.flattenOffset();
      },
    })
  ).current;

  return (
    <Animated.View
      {...panResponder.panHandlers}
      style={[
        {
          position: 'absolute' as const,
        },
        {
          transform: [{ translateX: position.x }, { translateY: position.y }],
        },
      ]}>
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
    </Animated.View>
  );
}

export function MediaEditor({
  visible,
  mediaUri,
  mediaType,
  onClose,
  onSave,
}: MediaEditorProps) {
  const [showTrimmer, setShowTrimmer] = useState(false);
  const [showStickerPicker, setShowStickerPicker] = useState(false);
  const [showTextOverlay, setShowTextOverlay] = useState(false);
  const [showDrawing, setShowDrawing] = useState(false);
  const [stickers, setStickers] = useState<Sticker[]>([]);
  const [textElements, setTextElements] = useState<TextElement[]>([]);
  const [drawings, setDrawings] = useState<DrawingLayer[]>([]);
  const [videoDuration, setVideoDuration] = useState(0);
  const [trimRange, setTrimRange] = useState({ start: 0, end: 0 });
  const viewShotRef = useRef<any>(null);
  const videoRef = useRef<any>(null);

  const handleAddSticker = (emoji: string) => {
    const newSticker: Sticker = {
      id: Date.now().toString(),
      emoji,
      x: SCREEN_WIDTH / 2 - 40,
      y: SCREEN_HEIGHT / 2 - 40,
      scale: 1,
      rotation: 0,
    };
    setStickers([...stickers, newSticker]);
    setShowStickerPicker(false);
  };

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

  const handleAddDrawing = (strokes: any[]) => {
    const newDrawing: DrawingLayer = {
      id: Date.now().toString(),
      strokes,
    };
    setDrawings([...drawings, newDrawing]);
  };

  const handleSave = async () => {
    try {
      if (mediaType === 'video') {
        onSave(mediaUri);
        return;
      }
      if (viewShotRef.current) {
        const uri = await viewShotRef.current.capture();
        onSave(uri);
      }
    } catch (error) {
      console.error('Error saving media:', error);
    }
  };

  return (
    <Modal visible={visible} animationType="slide" transparent={false}>
      <View style={styles.container}>
        <ViewShot ref={viewShotRef} style={styles.mediaContainer}>
          {mediaType === 'image' ? (
            <Image source={{ uri: mediaUri }} style={styles.media} resizeMode="contain" />
          ) : (
            <Video
              ref={videoRef}
              source={{ uri: mediaUri }}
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

          {stickers.map((sticker) => (
            <MovableSticker key={sticker.id} sticker={sticker} />
          ))}
          {textElements.map((text) => (
            <MovableText key={text.id} textElement={text} />
          ))}
        </ViewShot>

        <View style={styles.header}>
          <TouchableOpacity style={styles.closeButton} onPress={onClose}>
            <X size={28} color="#fff" />
          </TouchableOpacity>
          <TouchableOpacity style={styles.saveButton} onPress={handleSave}>
            <Text style={styles.saveButtonText}>Save</Text>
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

        <View style={styles.toolsContainer}>
          {mediaType === 'video' && (
            <TouchableOpacity
              style={styles.toolButton}
              onPress={() => setShowTrimmer(!showTrimmer)}>
              <Scissors size={24} color="#fff" />
              <Text style={styles.toolButtonText}>Trim</Text>
            </TouchableOpacity>
          )}
          <TouchableOpacity
            style={styles.toolButton}
            onPress={() => setShowTextOverlay(true)}>
            <Type size={24} color="#fff" />
            <Text style={styles.toolButtonText}>Text</Text>
          </TouchableOpacity>
          <TouchableOpacity
            style={styles.toolButton}
            onPress={() => setShowStickerPicker(true)}>
            <Smile size={24} color="#fff" />
            <Text style={styles.toolButtonText}>Stickers</Text>
          </TouchableOpacity>
          <TouchableOpacity style={styles.toolButton} onPress={() => setShowDrawing(true)}>
            <Pencil size={24} color="#fff" />
            <Text style={styles.toolButtonText}>Draw</Text>
          </TouchableOpacity>
        </View>
      </View>

      <Modal visible={showStickerPicker} animationType="slide" transparent>
        <View style={styles.modalOverlay}>
          <TouchableOpacity
            style={styles.modalBackdrop}
            activeOpacity={1}
            onPress={() => setShowStickerPicker(false)}
          />
          <MediaStickerPicker onStickerSelect={handleAddSticker} />
        </View>
      </Modal>

      <Modal visible={showTextOverlay} animationType="slide" transparent={false}>
        <TextOverlay onAddText={handleAddText} onClose={() => setShowTextOverlay(false)} />
      </Modal>

      <Modal visible={showDrawing} animationType="slide" transparent={false}>
        <DrawingCanvas
          onDone={handleAddDrawing}
          onClose={() => setShowDrawing(false)}
        />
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
  },
  saveButtonText: {
    color: '#fff',
    fontSize: 16,
    fontWeight: '600',
  },
  trimmerContainer: {
    position: 'absolute',
    bottom: 120,
    left: 0,
    right: 0,
  },
  toolsContainer: {
    position: 'absolute',
    bottom: Platform.OS === 'ios' ? 40 : 20,
    left: 0,
    right: 0,
    flexDirection: 'row',
    justifyContent: 'space-around',
    paddingHorizontal: 20,
  },
  toolButton: {
    alignItems: 'center',
    gap: 4,
    padding: 12,
    backgroundColor: 'rgba(0, 0, 0, 0.7)',
    borderRadius: 12,
    minWidth: 70,
  },
  toolButtonText: {
    color: '#fff',
    fontSize: 12,
    fontWeight: '500',
  },
  modalOverlay: {
    flex: 1,
    justifyContent: 'flex-end',
  },
  modalBackdrop: {
    flex: 1,
    backgroundColor: 'rgba(0, 0, 0, 0.5)',
  },
});
