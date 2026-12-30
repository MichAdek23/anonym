import { useRef, useState } from 'react';
import {
  Platform,
  Pressable,
  StyleSheet,
  Text,
  TextInput,
  View,
} from 'react-native';
import * as Clipboard from 'expo-clipboard';
import { CODE_LENGTH, normalizeCode, readCode } from '@/lib/crypto';
import { colors } from '@/lib/theme';

const HALF = CODE_LENGTH / 2;

interface CodeInputProps {
  /** What has been typed so far, without the dash. */
  value: string;
  onChange: (code: string) => void;
  onSubmit: () => void;
  invalid?: boolean;
  /** Called when something was pasted that holds no room code. */
  onUnreadable: () => void;
}

/**
 * One box for each character of a room code. A single invisible field on top does the
 * typing, so deleting, pasting and screen readers work as in any other field.
 */
export function CodeInput({
  value,
  onChange,
  onSubmit,
  invalid,
  onUnreadable,
}: CodeInputProps) {
  const [focused, setFocused] = useState(false);
  const field = useRef<TextInput>(null);

  const change = (next: string) => {
    // Pasting over a half-typed code: only the new part counts.
    const added = next.startsWith(value) ? next.slice(value.length) : next;
    const whole = readCode(added) ?? readCode(next);
    if (whole) onChange(whole);
    else if (/[/#]/.test(next)) onUnreadable();
    else onChange(normalizeCode(next).slice(0, CODE_LENGTH));
  };

  const paste = async () => {
    try {
      const code = readCode(await Clipboard.getStringAsync());
      if (code) onChange(code);
      else onUnreadable();
    } catch {
      // The browser said no; the field still accepts an ordinary paste.
      field.current?.focus();
    }
  };

  const active = Math.min(value.length, CODE_LENGTH - 1);

  return (
    <View>
      <View>
        <View
          style={styles.boxes}
          accessibilityElementsHidden
          importantForAccessibility="no-hide-descendants"
          aria-hidden
        >
          {Array.from({ length: CODE_LENGTH }, (_, i) => (
            <View
              key={i}
              testID="code-box"
              style={[
                styles.box,
                i === HALF && styles.secondHalf,
                !!value[i] && styles.filled,
                focused && i === active && styles.active,
                invalid && styles.invalid,
              ]}
            >
              <Text style={styles.character} maxFontSizeMultiplier={1.2}>
                {value[i] ?? ''}
              </Text>
            </View>
          ))}
        </View>
        <TextInput
          ref={field}
          style={styles.field}
          value={value}
          onChangeText={change}
          onFocus={() => setFocused(true)}
          onBlur={() => setFocused(false)}
          onSubmitEditing={onSubmit}
          // Typing always continues at the end, whichever box was tapped.
          selection={{ start: value.length, end: value.length }}
          caretHidden
          selectionColor="transparent"
          accessibilityLabel="Room code or invite link"
          accessibilityHint={`${CODE_LENGTH} letters and numbers`}
          autoCapitalize="characters"
          autoCorrect={false}
          autoComplete="off"
          spellCheck={false}
          returnKeyType="go"
        />
      </View>
      <Pressable
        style={styles.paste}
        onPress={paste}
        hitSlop={6}
        accessibilityRole="button"
      >
        <Text style={styles.pasteText}>Paste code or link</Text>
      </Pressable>
    </View>
  );
}

const styles = StyleSheet.create({
  boxes: { flexDirection: 'row', gap: 4 },
  box: {
    flex: 1,
    height: 48,
    borderRadius: 9,
    borderWidth: 1.5,
    borderColor: colors.border,
    backgroundColor: colors.bg,
    alignItems: 'center',
    justifyContent: 'center',
  },
  secondHalf: { marginLeft: 10 },
  filled: { borderColor: colors.textFaint },
  active: { borderColor: colors.primary, backgroundColor: colors.primarySoft },
  invalid: { borderColor: colors.danger },
  character: { color: colors.text, fontSize: 19, fontWeight: '700' },
  field: {
    ...StyleSheet.absoluteFillObject,
    color: 'transparent',
    backgroundColor: 'transparent',
    // Smaller text makes iPhone browsers zoom in.
    fontSize: 16,
    padding: 0,
    ...(Platform.OS === 'web'
      ? ({ outlineStyle: 'none', caretColor: 'transparent' } as object)
      : null),
  },
  paste: {
    alignSelf: 'center',
    justifyContent: 'center',
    height: 36,
    marginTop: 6,
  },
  pasteText: { color: colors.primary, fontSize: 14, fontWeight: '600' },
});
