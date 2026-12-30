import { useEffect, useRef, useState } from 'react';
import {
  ActivityIndicator,
  Image,
  PanResponder,
  Pressable,
  StyleSheet,
  Text,
  View,
} from 'react-native';
import * as ImageManipulator from 'expo-image-manipulator';
import { RotateCw } from 'lucide-react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { colors } from '@/lib/theme';

/** Crop frame in on-screen points, relative to the displayed image. */
interface Frame {
  x: number;
  y: number;
  w: number;
  h: number;
}

type Handle = 'move' | 'tl' | 'tr' | 'bl' | 'br';

const MIN_SIZE = 64;
const HANDLE = 44;

const RATIOS: { label: string; value: number | null }[] = [
  { label: 'Free', value: null },
  { label: 'Square', value: 1 },
  { label: '4:3', value: 4 / 3 },
  { label: '16:9', value: 16 / 9 },
  { label: '9:16', value: 9 / 16 },
];

const clamp = (value: number, min: number, max: number) =>
  Math.min(max, Math.max(min, value));

function fitFrame(width: number, height: number, ratio: number | null): Frame {
  if (!ratio) return { x: 0, y: 0, w: width, h: height };
  const w = Math.min(width, height * ratio);
  const h = w / ratio;
  return { x: (width - w) / 2, y: (height - h) / 2, w, h };
}

function resizeFrame(
  start: Frame,
  handle: Handle,
  dx: number,
  dy: number,
  bounds: { width: number; height: number },
  ratio: number | null,
): Frame {
  if (handle === 'move') {
    return {
      ...start,
      x: clamp(start.x + dx, 0, bounds.width - start.w),
      y: clamp(start.y + dy, 0, bounds.height - start.h),
    };
  }

  const left = handle === 'tl' || handle === 'bl';
  const top = handle === 'tl' || handle === 'tr';
  // The opposite corner stays put; the frame can grow only up to the image edge.
  const anchorX = left ? start.x + start.w : start.x;
  const anchorY = top ? start.y + start.h : start.y;
  const maxW = left ? anchorX : bounds.width - anchorX;
  const maxH = top ? anchorY : bounds.height - anchorY;

  let w = clamp(start.w + (left ? -dx : dx), Math.min(MIN_SIZE, maxW), maxW);
  let h = clamp(start.h + (top ? -dy : dy), Math.min(MIN_SIZE, maxH), maxH);
  if (ratio) {
    w = Math.min(w, maxH * ratio);
    h = w / ratio;
  }
  return {
    x: left ? anchorX - w : anchorX,
    y: top ? anchorY - h : anchorY,
    w,
    h,
  };
}

interface ImageCropEditorProps {
  imageUri: string;
  onDone: (uri: string) => void;
  onCancel: () => void;
}

export function ImageCropEditor({
  imageUri,
  onDone,
  onCancel,
}: ImageCropEditorProps) {
  const insets = useSafeAreaInsets();
  const [image, setImage] = useState<{
    uri: string;
    width: number;
    height: number;
  } | null>(null);
  const [stage, setStage] = useState({ width: 0, height: 0 });
  const [ratio, setRatio] = useState<number | null>(null);
  const [frame, setFrame] = useState<Frame | null>(null);
  const [busy, setBusy] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const process = async (work: () => Promise<void>) => {
    setBusy(true);
    setError(null);
    try {
      await work();
    } catch (e) {
      console.error('Error editing image:', e);
      setError('Couldn’t edit this image.');
    }
    setBusy(false);
  };

  // An empty edit bakes in the camera orientation and reports the true pixel size.
  useEffect(() => {
    process(async () =>
      setImage(await ImageManipulator.manipulateAsync(imageUri, [])),
    );
  }, [imageUri]);

  const scale =
    image && stage.width
      ? Math.min(stage.width / image.width, stage.height / image.height)
      : 0;
  const shown = {
    width: (image?.width ?? 0) * scale,
    height: (image?.height ?? 0) * scale,
  };

  useEffect(() => {
    if (shown.width > 0) setFrame(fitFrame(shown.width, shown.height, ratio));
  }, [shown.width, shown.height, ratio]);

  const latest = useRef({ frame, shown, ratio });
  latest.current = { frame, shown, ratio };
  const start = useRef<Frame | null>(null);

  const responders = useRef(
    Object.fromEntries(
      (['move', 'tl', 'tr', 'bl', 'br'] as Handle[]).map((handle) => [
        handle,
        PanResponder.create({
          onStartShouldSetPanResponder: () => true,
          onMoveShouldSetPanResponder: () => true,
          onPanResponderTerminationRequest: () => false,
          onPanResponderGrant: () => {
            start.current = latest.current.frame;
          },
          onPanResponderMove: (_, g) => {
            if (!start.current) return;
            const { shown: bounds, ratio: lock } = latest.current;
            setFrame(
              resizeFrame(start.current, handle, g.dx, g.dy, bounds, lock),
            );
          },
        }),
      ]),
    ) as Record<Handle, ReturnType<typeof PanResponder.create>>,
  ).current;

  const rotate = () =>
    process(async () => {
      if (image)
        setImage(
          await ImageManipulator.manipulateAsync(image.uri, [{ rotate: 90 }]),
        );
    });

  const apply = () =>
    process(async () => {
      if (!image || !frame) return;
      const originX = clamp(Math.round(frame.x / scale), 0, image.width - 1);
      const originY = clamp(Math.round(frame.y / scale), 0, image.height - 1);
      const width = clamp(
        Math.round(frame.w / scale),
        1,
        image.width - originX,
      );
      const height = clamp(
        Math.round(frame.h / scale),
        1,
        image.height - originY,
      );
      const isWhole = width === image.width && height === image.height;
      const result = isWhole
        ? image
        : await ImageManipulator.manipulateAsync(
            image.uri,
            [{ crop: { originX, originY, width, height } }],
            { compress: 0.95, format: ImageManipulator.SaveFormat.JPEG },
          );
      onDone(result.uri);
    });

  return (
    <View
      style={[
        styles.container,
        {
          paddingTop: Math.max(insets.top, 12),
          paddingBottom: Math.max(insets.bottom, 12),
        },
      ]}
    >
      <View style={styles.header}>
        <Pressable
          style={styles.textButton}
          onPress={onCancel}
          accessibilityRole="button"
        >
          <Text style={styles.cancel}>Cancel</Text>
        </Pressable>
        <Text style={styles.title}>Crop</Text>
        <Pressable
          style={styles.textButton}
          onPress={apply}
          disabled={busy || !frame}
          accessibilityRole="button"
        >
          <Text style={[styles.done, (busy || !frame) && styles.disabled]}>
            Done
          </Text>
        </Pressable>
      </View>

      <View style={styles.stageOuter}>
        <View
          style={styles.stage}
          onLayout={(e) => {
            const { width, height } = e.nativeEvent.layout;
            setStage({ width, height });
          }}
        >
          {image && frame && (
            <View style={shown}>
              <Image source={{ uri: image.uri }} style={shown} />
              <View
                pointerEvents="none"
                style={[
                  styles.shade,
                  { left: 0, right: 0, top: 0, height: frame.y },
                ]}
              />
              <View
                pointerEvents="none"
                style={[
                  styles.shade,
                  { left: 0, right: 0, top: frame.y + frame.h, bottom: 0 },
                ]}
              />
              <View
                pointerEvents="none"
                style={[
                  styles.shade,
                  { left: 0, width: frame.x, top: frame.y, height: frame.h },
                ]}
              />
              <View
                pointerEvents="none"
                style={[
                  styles.shade,
                  {
                    left: frame.x + frame.w,
                    right: 0,
                    top: frame.y,
                    height: frame.h,
                  },
                ]}
              />
              <View
                {...responders.move.panHandlers}
                accessibilityLabel="Crop area"
                style={[
                  styles.frame,
                  {
                    left: frame.x,
                    top: frame.y,
                    width: frame.w,
                    height: frame.h,
                  },
                ]}
              >
                <View
                  pointerEvents="none"
                  style={[styles.gridV, { left: '33.33%' }]}
                />
                <View
                  pointerEvents="none"
                  style={[styles.gridV, { left: '66.66%' }]}
                />
                <View
                  pointerEvents="none"
                  style={[styles.gridH, { top: '33.33%' }]}
                />
                <View
                  pointerEvents="none"
                  style={[styles.gridH, { top: '66.66%' }]}
                />
              </View>
              {(['tl', 'tr', 'bl', 'br'] as const).map((corner) => {
                const isLeft = corner === 'tl' || corner === 'bl';
                const isTop = corner === 'tl' || corner === 'tr';
                return (
                  <View
                    key={corner}
                    {...responders[corner].panHandlers}
                    style={[
                      styles.handle,
                      {
                        left:
                          (isLeft ? frame.x : frame.x + frame.w) - HANDLE / 2,
                        top: (isTop ? frame.y : frame.y + frame.h) - HANDLE / 2,
                      },
                    ]}
                  >
                    <View style={styles.handleDot} />
                  </View>
                );
              })}
            </View>
          )}
          {busy && (
            <ActivityIndicator
              style={StyleSheet.absoluteFill}
              size="large"
              color={colors.primary}
            />
          )}
        </View>
      </View>

      {error && <Text style={styles.error}>{error}</Text>}

      <View style={styles.controls}>
        <Pressable
          style={styles.rotate}
          onPress={rotate}
          disabled={busy}
          accessibilityRole="button"
          accessibilityLabel="Rotate"
        >
          <RotateCw size={20} color="#fff" />
        </Pressable>
        {RATIOS.map(({ label, value }) => (
          <Pressable
            key={label}
            style={[styles.ratio, ratio === value && styles.ratioActive]}
            onPress={() => setRatio(value)}
            accessibilityRole="radio"
            accessibilityState={{ checked: ratio === value }}
          >
            <Text
              style={[
                styles.ratioText,
                ratio === value && styles.ratioTextActive,
              ]}
            >
              {label}
            </Text>
          </Pressable>
        ))}
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: '#000' },
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: 8,
  },
  title: { color: '#fff', fontSize: 17, fontWeight: '700' },
  textButton: {
    minWidth: 72,
    height: 44,
    paddingHorizontal: 10,
    alignItems: 'center',
    justifyContent: 'center',
  },
  cancel: { color: '#fff', fontSize: 16 },
  done: { color: '#7fd18a', fontSize: 16, fontWeight: '700' },
  disabled: { opacity: 0.4 },
  // The margin keeps corner handles reachable when the frame touches the image edge.
  stageOuter: { flex: 1, padding: 24 },
  stage: { flex: 1, alignItems: 'center', justifyContent: 'center' },
  shade: { position: 'absolute', backgroundColor: 'rgba(0, 0, 0, 0.6)' },
  frame: { position: 'absolute', borderWidth: 1.5, borderColor: '#fff' },
  gridV: {
    position: 'absolute',
    top: 0,
    bottom: 0,
    width: StyleSheet.hairlineWidth,
    backgroundColor: 'rgba(255,255,255,0.5)',
  },
  gridH: {
    position: 'absolute',
    left: 0,
    right: 0,
    height: StyleSheet.hairlineWidth,
    backgroundColor: 'rgba(255,255,255,0.5)',
  },
  handle: {
    position: 'absolute',
    width: HANDLE,
    height: HANDLE,
    alignItems: 'center',
    justifyContent: 'center',
  },
  handleDot: {
    width: 18,
    height: 18,
    borderRadius: 9,
    backgroundColor: '#fff',
  },
  error: {
    color: colors.danger,
    textAlign: 'center',
    fontSize: 14,
    paddingBottom: 8,
  },
  controls: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 6,
    paddingHorizontal: 10,
    paddingVertical: 8,
  },
  rotate: {
    width: 42,
    height: 42,
    borderRadius: 21,
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: colors.surfaceRaised,
    marginRight: 4,
  },
  ratio: {
    height: 38,
    paddingHorizontal: 11,
    borderRadius: 19,
    justifyContent: 'center',
  },
  ratioActive: { backgroundColor: colors.surfaceRaised },
  ratioText: { color: colors.textMuted, fontSize: 14, fontWeight: '600' },
  ratioTextActive: { color: '#fff' },
});
