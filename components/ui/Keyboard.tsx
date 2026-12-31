import { ReactNode, useEffect, useState } from 'react';
import {
  Keyboard,
  KeyboardAvoidingView,
  Platform,
  ScrollView,
  ScrollViewProps,
  StyleProp,
  StyleSheet,
  View,
  ViewStyle,
} from 'react-native';

/** Height a phone's on-screen keyboard covers in the browser, which doesn't make room itself. */
function useBrowserKeyboard(): number {
  const [height, setHeight] = useState(0);

  useEffect(() => {
    const viewport = Platform.OS === 'web' ? window.visualViewport : null;
    if (!viewport) return;
    const measure = () => {
      if (viewport.scale > 1.05) return; // zoomed in, not a keyboard
      const covered = Math.round(window.innerHeight - viewport.height);
      setHeight(covered > 100 ? covered : 0);
      if (covered > 100) window.scrollTo(0, 0);
    };
    measure();
    viewport.addEventListener('resize', measure);
    return () => viewport.removeEventListener('resize', measure);
  }, []);

  useEffect(() => {
    if (height > 0)
      document.activeElement?.scrollIntoView({ block: 'nearest' });
  }, [height]);

  return height;
}

export function useKeyboardOpen(): boolean {
  const browserHeight = useBrowserKeyboard();
  const [open, setOpen] = useState(() => Keyboard.isVisible());

  useEffect(() => {
    if (Platform.OS === 'web') return;
    const ios = Platform.OS === 'ios';
    const show = Keyboard.addListener(
      ios ? 'keyboardWillShow' : 'keyboardDidShow',
      () => setOpen(true),
    );
    const hide = Keyboard.addListener(
      ios ? 'keyboardWillHide' : 'keyboardDidHide',
      () => setOpen(false),
    );
    return () => {
      show.remove();
      hide.remove();
    };
  }, []);

  return open || browserHeight > 0;
}

interface KeyboardViewProps {
  children: ReactNode;
  style?: StyleProp<ViewStyle>;
}

/**
 * Keeps its content above the keyboard. It measures from the top of the window, so it has
 * to be the outermost view of a screen or modal.
 */
export function KeyboardView({ children, style }: KeyboardViewProps) {
  const browserHeight = useBrowserKeyboard();
  const open = useKeyboardOpen();
  if (Platform.OS === 'web') {
    return (
      <View style={[styles.fill, style, { paddingBottom: browserHeight }]}>
        {children}
      </View>
    );
  }
  // Android needs this too: edge-to-edge apps are no longer resized by the system.
  return (
    <KeyboardAvoidingView
      behavior="padding"
      // On Android it keeps a gap as tall as the status bar after the keyboard has gone.
      enabled={Platform.OS === 'ios' || open}
      style={[styles.fill, style]}
    >
      {children}
    </KeyboardAvoidingView>
  );
}

/** A scrolling screen that brings the focused field into view above the keyboard. */
export function KeyboardScrollView(props: ScrollViewProps) {
  const scroll = (
    <ScrollView
      style={styles.fill}
      keyboardShouldPersistTaps="handled"
      keyboardDismissMode="interactive"
      automaticallyAdjustKeyboardInsets
      {...props}
    />
  );
  return Platform.OS === 'ios' ? scroll : <KeyboardView>{scroll}</KeyboardView>;
}

const styles = StyleSheet.create({ fill: { flex: 1 } });
