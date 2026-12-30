import { ReactNode, useEffect, useRef, useState } from 'react';
import {
  Animated,
  Modal,
  PanResponder,
  Platform,
  Pressable,
  StyleSheet,
  View,
  useWindowDimensions,
} from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { KeyboardView } from '@/components/ui/Keyboard';
import { colors, DESKTOP_BREAKPOINT } from '@/lib/theme';

const CLOSE_MS = 180;

/**
 * Runs `action` once a closing sheet is fully gone. iOS refuses to present a
 * modal or share sheet while another modal is still being dismissed.
 */
export function afterSheetCloses(action: () => void) {
  setTimeout(action, Platform.OS === 'web' ? CLOSE_MS : CLOSE_MS + 220);
}

interface BottomSheetProps {
  visible: boolean;
  onClose: () => void;
  children: ReactNode;
  /** Fixed height, for sheets whose content scrolls. Otherwise fits the content. */
  height?: number;
  accessibilityLabel: string;
}

/** Slides up from the bottom on phones and shows as a centred dialog on wide screens. */
export function BottomSheet({
  visible,
  onClose,
  children,
  height,
  accessibilityLabel,
}: BottomSheetProps) {
  const insets = useSafeAreaInsets();
  const window = useWindowDimensions();
  const isDesktop = window.width >= DESKTOP_BREAKPOINT;
  const [mounted, setMounted] = useState(visible);
  const progress = useRef(new Animated.Value(0)).current;
  const drag = useRef(new Animated.Value(0)).current;
  const onCloseRef = useRef(onClose);
  onCloseRef.current = onClose;

  useEffect(() => {
    if (visible) {
      setMounted(true);
      drag.setValue(0);
      Animated.spring(progress, {
        toValue: 1,
        useNativeDriver: true,
        tension: 90,
        friction: 14,
      }).start();
    } else {
      Animated.timing(progress, {
        toValue: 0,
        duration: CLOSE_MS,
        useNativeDriver: true,
      }).start(({ finished }) => finished && setMounted(false));
    }
  }, [visible, progress, drag]);

  const pan = useRef(
    PanResponder.create({
      onStartShouldSetPanResponder: () => true,
      onMoveShouldSetPanResponder: () => true,
      onPanResponderMove: (_, g) => drag.setValue(Math.max(0, g.dy)),
      onPanResponderRelease: (_, g) => {
        if (g.dy > 70 || g.vy > 0.8) onCloseRef.current();
        else
          Animated.spring(drag, { toValue: 0, useNativeDriver: true }).start();
      },
      onPanResponderTerminate: () =>
        Animated.spring(drag, { toValue: 0, useNativeDriver: true }).start(),
    }),
  ).current;

  if (!mounted) return null;

  const maxHeight = window.height - insets.top - 24;

  return (
    <Modal
      visible
      transparent
      animationType="none"
      onRequestClose={onClose}
      statusBarTranslucent
    >
      <KeyboardView style={[styles.root, isDesktop && styles.rootDesktop]}>
        <Animated.View style={[styles.scrim, { opacity: progress }]}>
          <Pressable
            style={StyleSheet.absoluteFill}
            onPress={onClose}
            accessibilityRole="button"
            accessibilityLabel="Close"
          />
        </Animated.View>
        <Animated.View
          accessibilityViewIsModal
          accessibilityLabel={accessibilityLabel}
          style={[
            styles.sheet,
            isDesktop
              ? styles.sheetDesktop
              : { paddingBottom: Math.max(insets.bottom, 12) },
            { maxHeight },
            height ? { height: Math.min(height, maxHeight) } : null,
            {
              opacity: isDesktop ? progress : 1,
              transform: [
                {
                  translateY: Animated.add(
                    progress.interpolate({
                      inputRange: [0, 1],
                      outputRange: [isDesktop ? 24 : (height ?? 420), 0],
                    }),
                    drag,
                  ),
                },
              ],
            },
          ]}
        >
          {!isDesktop && (
            <View style={styles.handleArea} {...pan.panHandlers}>
              <View style={styles.handle} />
            </View>
          )}
          {children}
        </Animated.View>
      </KeyboardView>
    </Modal>
  );
}

const styles = StyleSheet.create({
  root: { flex: 1, justifyContent: 'flex-end' },
  rootDesktop: { justifyContent: 'center', alignItems: 'center' },
  scrim: { ...StyleSheet.absoluteFillObject, backgroundColor: colors.scrim },
  sheet: {
    flexShrink: 1,
    backgroundColor: colors.surface,
    borderTopLeftRadius: 22,
    borderTopRightRadius: 22,
    overflow: 'hidden',
  },
  sheetDesktop: {
    width: 440,
    borderRadius: 18,
    paddingVertical: 16,
    borderWidth: 1,
    borderColor: colors.border,
  },
  handleArea: { alignItems: 'center', paddingTop: 10, paddingBottom: 14 },
  handle: { width: 38, height: 4, borderRadius: 2, backgroundColor: '#4a514b' },
});
