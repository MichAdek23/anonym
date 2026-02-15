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
  Animated,
  Platform,
  ScrollView,
  ActivityIndicator,
} from 'react-native';
import { Video, ResizeMode } from 'expo-av';
import { X, Scissors, Type, Smile, Pencil, Undo2, Trash2, Check } from 'lucide-react-native';
import { VideoTrimmer } from './VideoTrimmer';
import { MediaStickerPicker } from './MediaStickerPicker';
import { TextOverlay, TextStyle } from './TextOverlay';
import Svg, { Path } from 'react-native-svg';
import ViewShot from 'react-native-view-shot';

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

interface Point {
  x: number;
  y: number;
}

interface Stroke {
  points: Point[];
  color: string;
  width: number;
}

interface MovableStickerProps {
  sticker: Sticker;
  onPositionChange?: (id: string, x: number, y: number) => void;
}

function MovableSticker({ sticker, onPositionChange }: MovableStickerProps) {
  const [position, setPosition] = useState({ x: sticker.x, y: sticker.y });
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
        onPositionChange?.(sticker.id, newX, newY);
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
      <Text style={{ fontSize: 60 }}>{sticker.emoji}</Text>
    </View>
  );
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

const DRAW_COLORS = [
  '#FFFFFF', '#FF3B30', '#FF9500', '#FFCC00', '#34C759',
  '#00C7BE', '#007AFF', '#5856D6', '#AF52DE', '#FF2D55',
];

const BRUSH_SIZES = [2, 4, 8, 12, 16];

function pointsToPath(points: Point[]) {
  if (points.length === 0) return '';
  let path = `M ${points[0].x} ${points[0].y}`;
  for (let i = 1; i < points.length; i++) {
    const xMid = (points[i].x + points[i - 1].x) / 2;
    const yMid = (points[i].y + points[i - 1].y) / 2;
    path += ` Q ${points[i - 1].x} ${points[i - 1].y} ${xMid} ${yMid}`;
  }
  if (points.length > 1) {
    const lastPoint = points[points.length - 1];
    path += ` L ${lastPoint.x} ${lastPoint.y}`;
  }
  return path;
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
  const [isDrawing, setIsDrawing] = useState(false);
  const [stickers, setStickers] = useState<Sticker[]>([]);
  const [textElements, setTextElements] = useState<TextElement[]>([]);
  const [strokes, setStrokes] = useState<Stroke[]>([]);
  const [currentStroke, setCurrentStroke] = useState<Point[]>([]);
  const [drawColor, setDrawColor] = useState('#FF3B30');
  const [brushSize, setBrushSize] = useState(4);
  const [videoDuration, setVideoDuration] = useState(0);
  const [trimRange, setTrimRange] = useState({ start: 0, end: 0 });
  const [isCapturing, setIsCapturing] = useState(false);
  const [imageLoaded, setImageLoaded] = useState(false);
  const viewShotRef = useRef<any>(null);
  const videoRef = useRef<any>(null);
  const currentStrokeRef = useRef<Point[]>([]);

  useEffect(() => {
    setImageLoaded(false);
    setStickers([]);
    setTextElements([]);
    setStrokes([]);
  }, [mediaUri]);

  const drawPanResponder = useRef(
    PanResponder.create({
      onStartShouldSetPanResponder: () => true,
      onMoveShouldSetPanResponder: () => true,
      onPanResponderGrant: (event) => {
        const { locationX, locationY } = event.nativeEvent;
        const pts = [{ x: locationX, y: locationY }];
        currentStrokeRef.current = pts;
        setCurrentStroke(pts);
      },
      onPanResponderMove: (event) => {
        const { locationX, locationY } = event.nativeEvent;
        const pts = [...currentStrokeRef.current, { x: locationX, y: locationY }];
        currentStrokeRef.current = pts;
        setCurrentStroke(pts);
      },
      onPanResponderRelease: () => {
        const pts = currentStrokeRef.current;
        if (pts.length > 0) {
          setStrokes((prev) => [
            ...prev,
            { points: pts, color: drawColor, width: brushSize },
          ]);
          currentStrokeRef.current = [];
          setCurrentStroke([]);
        }
      },
    })
  ).current;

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

  const handleStickerPositionChange = (id: string, x: number, y: number) => {
    setStickers(prevStickers =>
      prevStickers.map(sticker =>
        sticker.id === id ? { ...sticker, x, y } : sticker
      )
    );
  };

  const handleTextPositionChange = (id: string, x: number, y: number) => {
    setTextElements(prevText =>
      prevText.map(text =>
        text.id === id ? { ...text, x, y } : text
      )
    );
  };

  const handleSave = async () => {
    try {
      setIsCapturing(true);

      if (mediaType === 'video') {
        onSave(mediaUri);
        setIsCapturing(false);
        return;
      }

      const hasEdits = stickers.length > 0 || textElements.length > 0 || strokes.length > 0;

      if (hasEdits && viewShotRef.current) {
        console.log('🎨 Capturing with edits:', {
          stickers: stickers.length,
          textElements: textElements.length,
          strokes: strokes.length,
        });

        // Wait longer to ensure all elements are fully rendered
        await new Promise(resolve => setTimeout(resolve, 1000));

        const uri = await viewShotRef.current.capture({
          format: 'png',
          quality: 1.0,
          result: 'tmpfile',
        });

        console.log('✅ Captured edited image:', uri);

        setIsCapturing(false);
        onSave(uri);
      } else {
        console.log('📷 No edits, using original image');
        setIsCapturing(false);
        onSave(mediaUri);
      }
    } catch (error) {
      console.error('❌ Error saving media:', error);
      setIsCapturing(false);
      onSave(mediaUri);
    }
  };

  const handleUndoDraw = () => {
    setStrokes((prev) => prev.slice(0, -1));
  };

  const handleClearDraw = () => {
    setStrokes([]);
  };

  const renderStrokes = () => (
    <Svg
      style={StyleSheet.absoluteFill}
      width={SCREEN_WIDTH}
      height={SCREEN_HEIGHT}
      pointerEvents="none">
      {strokes.map((stroke, index) => (
        <Path
          key={index}
          d={pointsToPath(stroke.points)}
          stroke={stroke.color}
          strokeWidth={stroke.width}
          fill="none"
          strokeLinecap="round"
          strokeLinejoin="round"
        />
      ))}
      {currentStroke.length > 0 && (
        <Path
          d={pointsToPath(currentStroke)}
          stroke={drawColor}
          strokeWidth={brushSize}
          fill="none"
          strokeLinecap="round"
          strokeLinejoin="round"
        />
      )}
    </Svg>
  );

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
                  source={{ uri: mediaUri }}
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

              <View
                style={StyleSheet.absoluteFill}
                pointerEvents="none"
              >
                {renderStrokes()}
              </View>

              <View
                style={StyleSheet.absoluteFill}
                pointerEvents="box-none"
              >
                {stickers.map((sticker) => (
                  <MovableSticker
                    key={sticker.id}
                    sticker={sticker}
                    onPositionChange={handleStickerPositionChange}
                  />
                ))}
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

        {isDrawing && (
          <View
            style={StyleSheet.absoluteFill}
            pointerEvents="box-none">
            <View style={styles.drawTouchArea} {...drawPanResponder.panHandlers} />
          </View>
        )}

        <View style={styles.header}>
          <TouchableOpacity
            style={styles.closeButton}
            onPress={isDrawing ? () => setIsDrawing(false) : onClose}
            disabled={isCapturing}>
            <X size={28} color="#fff" />
          </TouchableOpacity>
          {isDrawing ? (
            <TouchableOpacity style={styles.saveButton} onPress={() => setIsDrawing(false)}>
              <Check size={20} color="#fff" />
              <Text style={styles.saveButtonText}>Done</Text>
            </TouchableOpacity>
          ) : (
            <TouchableOpacity
              style={[
                styles.saveButton,
                (isCapturing || (mediaType === 'image' && !imageLoaded)) && styles.saveButtonDisabled
              ]}
              onPress={handleSave}
              disabled={isCapturing || (mediaType === 'image' && !imageLoaded)}>
              <Text style={styles.saveButtonText}>
                {isCapturing ? 'Saving...' : !imageLoaded && mediaType === 'image' ? 'Loading...' : 'Save'}
              </Text>
            </TouchableOpacity>
          )}
        </View>

        {isCapturing && (
          <View style={styles.capturingOverlay}>
            <ActivityIndicator size="large" color="#fff" />
            <Text style={styles.capturingText}>Preparing your edit...</Text>
          </View>
        )}

        {showTrimmer && mediaType === 'video' && (
          <View style={styles.trimmerContainer}>
            <VideoTrimmer
              duration={videoDuration}
              onTrimChange={(start, end) => setTrimRange({ start, end })}
            />
          </View>
        )}

        {isDrawing ? (
          <View style={styles.drawControls}>
            <View style={styles.drawActions}>
              <TouchableOpacity
                style={[styles.drawActionButton, strokes.length === 0 && styles.drawActionDisabled]}
                onPress={handleUndoDraw}
                disabled={strokes.length === 0}>
                <Undo2 size={20} color={strokes.length === 0 ? '#555' : '#fff'} />
              </TouchableOpacity>
              <TouchableOpacity
                style={[styles.drawActionButton, strokes.length === 0 && styles.drawActionDisabled]}
                onPress={handleClearDraw}
                disabled={strokes.length === 0}>
                <Trash2 size={20} color={strokes.length === 0 ? '#555' : '#fff'} />
              </TouchableOpacity>
            </View>

            <ScrollView horizontal showsHorizontalScrollIndicator={false}>
              <View style={styles.drawColorRow}>
                {DRAW_COLORS.map((color) => (
                  <TouchableOpacity
                    key={color}
                    style={[
                      styles.drawColorButton,
                      { backgroundColor: color },
                      drawColor === color && styles.drawColorActive,
                    ]}
                    onPress={() => setDrawColor(color)}
                  />
                ))}
              </View>
            </ScrollView>

            <View style={styles.drawSizeRow}>
              {BRUSH_SIZES.map((size) => (
                <TouchableOpacity
                  key={size}
                  style={[
                    styles.drawSizeButton,
                    brushSize === size && styles.drawSizeActive,
                  ]}
                  onPress={() => setBrushSize(size)}>
                  <View
                    style={{
                      width: size * 2,
                      height: size * 2,
                      borderRadius: size,
                      backgroundColor: '#fff',
                    }}
                  />
                </TouchableOpacity>
              ))}
            </View>
          </View>
        ) : (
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
            <TouchableOpacity style={styles.toolButton} onPress={() => setIsDrawing(true)}>
              <Pencil size={24} color="#fff" />
              <Text style={styles.toolButtonText}>Draw</Text>
            </TouchableOpacity>
          </View>
        )}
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
  drawTouchArea: {
    position: 'absolute',
    top: 80,
    left: 0,
    right: 0,
    bottom: 160,
  },
  drawControls: {
    position: 'absolute',
    bottom: Platform.OS === 'ios' ? 30 : 10,
    left: 0,
    right: 0,
    paddingHorizontal: 16,
    gap: 12,
    backgroundColor: 'rgba(0, 0, 0, 0.7)',
    paddingVertical: 16,
    marginHorizontal: 10,
    borderRadius: 16,
  },
  drawActions: {
    flexDirection: 'row',
    gap: 10,
  },
  drawActionButton: {
    width: 40,
    height: 40,
    justifyContent: 'center',
    alignItems: 'center',
    backgroundColor: 'rgba(255, 255, 255, 0.15)',
    borderRadius: 20,
  },
  drawActionDisabled: {
    opacity: 0.3,
  },
  drawColorRow: {
    flexDirection: 'row',
    gap: 10,
    alignItems: 'center',
  },
  drawColorButton: {
    width: 30,
    height: 30,
    borderRadius: 15,
    borderWidth: 2,
    borderColor: 'transparent',
  },
  drawColorActive: {
    borderColor: '#4CAF50',
    borderWidth: 3,
  },
  drawSizeRow: {
    flexDirection: 'row',
    gap: 10,
    alignItems: 'center',
  },
  drawSizeButton: {
    width: 44,
    height: 44,
    justifyContent: 'center',
    alignItems: 'center',
    backgroundColor: 'rgba(255, 255, 255, 0.1)',
    borderRadius: 8,
  },
  drawSizeActive: {
    backgroundColor: 'rgba(76, 175, 80, 0.3)',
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
