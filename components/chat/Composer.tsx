import {
  forwardRef,
  useCallback,
  useEffect,
  useImperativeHandle,
  useRef,
  useState,
} from 'react';
import {
  Platform,
  Pressable,
  StyleSheet,
  Text,
  TextInput,
  View,
} from 'react-native';
import * as Clipboard from 'expo-clipboard';
import {
  Camera,
  Mic,
  ClipboardPaste,
  Plus,
  SendHorizontal,
  Smile,
  X,
} from 'lucide-react-native';
import { Message } from '@/types/chat';
import { colors } from '@/lib/theme';
import { MediaThumb } from './MediaThumb';
import { describeMessage } from './MessageBubble';

const MAX_INPUT_HEIGHT = 124;
const CAMERA_ENABLED = Platform.OS !== 'web';

export interface ComposerHandle {
  insert: (text: string) => void;
  focus: () => void;
}

interface ComposerProps {
  replyingTo: Message | null;
  replyLabel: string;
  sendOnEnter: boolean;
  onCancelReply: () => void;
  onSend: (text: string) => void;
  onType: (hasText: boolean) => void;
  onAttach: () => void;
  onExpressions: () => void;
  onCamera: () => void;
  /** Missing where voice notes can't be recorded. */
  onVoice?: () => void;
  /** Out of sight while recording, so a half-written message survives. */
  hidden?: boolean;
  onPasteImage: (uri: string) => void;
}

export const Composer = forwardRef<ComposerHandle, ComposerProps>(
  function Composer(
    {
      replyingTo,
      replyLabel,
      sendOnEnter,
      onCancelReply,
      onSend,
      onType,
      onAttach,
      onExpressions,
      onCamera,
      onVoice,
      hidden,
      onPasteImage,
    },
    ref,
  ) {
    const [text, setText] = useState('');
    const [clipboardHasImage, setClipboardHasImage] = useState(false);
    const inputRef = useRef<TextInput>(null);
    const selection = useRef({ start: 0, end: 0 });
    const canSend = text.trim().length > 0;

    useImperativeHandle(ref, () => ({
      focus: () => inputRef.current?.focus(),
      insert: (value) => {
        setText((current) => {
          const start = Math.min(selection.current.start, current.length);
          const end = Math.min(selection.current.end, current.length);
          selection.current = {
            start: start + value.length,
            end: start + value.length,
          };
          return current.slice(0, start) + value + current.slice(end);
        });
      },
    }));

    // Native inputs grow by themselves; a web textarea has to be measured.
    useEffect(() => {
      if (Platform.OS !== 'web') return;
      const element = inputRef.current as unknown as HTMLTextAreaElement | null;
      if (!element?.style) return;
      element.style.height = 'auto';
      element.style.height = `${Math.min(element.scrollHeight, MAX_INPUT_HEIGHT)}px`;
    }, [text]);

    const checkClipboard = useCallback(async () => {
      if (Platform.OS === 'web') return;
      // Only asks whether an image exists; the contents are read when the chip is tapped.
      setClipboardHasImage(await Clipboard.hasImageAsync().catch(() => false));
    }, []);

    const pasteImage = async () => {
      setClipboardHasImage(false);
      const image = await Clipboard.getImageAsync({ format: 'png' }).catch(
        () => null,
      );
      if (image?.data) onPasteImage(image.data);
    };

    const send = () => {
      if (!canSend) return;
      onSend(text.trim());
      setText('');
      selection.current = { start: 0, end: 0 };
    };

    return (
      <View>
        {replyingTo && (
          <View style={styles.reply}>
            {replyingTo.media?.kind === 'image' && (
              <MediaThumb media={replyingTo.media} style={styles.replyThumb} />
            )}
            <View style={styles.replyBody}>
              <Text style={styles.replyLabel} numberOfLines={1}>
                {replyLabel}
              </Text>
              <Text style={styles.replyText} numberOfLines={1}>
                {describeMessage(replyingTo)}
              </Text>
            </View>
            <Pressable
              style={styles.iconButton}
              onPress={onCancelReply}
              accessibilityRole="button"
              accessibilityLabel="Cancel reply"
            >
              <X size={20} color={colors.textMuted} />
            </Pressable>
          </View>
        )}

        {clipboardHasImage && !canSend && (
          <View style={styles.pasteRow}>
            <Pressable
              style={styles.pasteChip}
              onPress={pasteImage}
              accessibilityRole="button"
            >
              <ClipboardPaste size={16} color={colors.primary} />
              <Text style={styles.pasteText}>Paste copied image</Text>
            </Pressable>
          </View>
        )}

        <View style={[styles.row, hidden && styles.hidden]}>
          <Pressable
            style={styles.iconButton}
            onPress={onAttach}
            accessibilityRole="button"
            accessibilityLabel="Add photos, videos or stickers"
          >
            <Plus size={26} color={colors.primary} />
          </Pressable>

          <View style={styles.field}>
            <TextInput
              ref={inputRef}
              style={[
                styles.input,
                Platform.OS === 'web' &&
                  ({ outlineStyle: 'none', resize: 'none' } as any),
              ]}
              value={text}
              onChangeText={(value) => {
                setText(value);
                onType(value.trim().length > 0);
              }}
              onSelectionChange={(e) => {
                selection.current = e.nativeEvent.selection;
              }}
              onFocus={checkClipboard}
              placeholder="Message"
              placeholderTextColor={colors.textFaint}
              accessibilityLabel="Message"
              multiline
              {...(Platform.OS === 'web' ? { rows: 1 } : {})}
              {...(sendOnEnter
                ? {
                    onKeyPress: (e: any) => {
                      const { key, shiftKey, isComposing } = e.nativeEvent;
                      if (key === 'Enter' && !shiftKey && !isComposing) {
                        e.preventDefault();
                        send();
                      }
                    },
                  }
                : {})}
            />
            <Pressable
              style={styles.fieldButton}
              onPress={onExpressions}
              accessibilityRole="button"
              accessibilityLabel="Emoji and stickers"
            >
              <Smile size={23} color={colors.textMuted} />
            </Pressable>
          </View>

          {!canSend && onVoice ? (
            <Pressable
              style={[styles.round, styles.camera]}
              onPress={onVoice}
              accessibilityRole="button"
              accessibilityLabel="Record a voice note"
            >
              <Mic size={22} color={colors.text} />
            </Pressable>
          ) : !canSend && CAMERA_ENABLED ? (
            <Pressable
              style={[styles.round, styles.camera]}
              onPress={onCamera}
              accessibilityRole="button"
              accessibilityLabel="Open camera"
            >
              <Camera size={22} color={colors.text} />
            </Pressable>
          ) : (
            <Pressable
              style={[
                styles.round,
                canSend ? styles.send : styles.sendDisabled,
              ]}
              onPress={send}
              disabled={!canSend}
              accessibilityRole="button"
              accessibilityLabel="Send message"
            >
              <SendHorizontal
                size={21}
                color={canSend ? colors.onPrimary : colors.textFaint}
              />
            </Pressable>
          )}
        </View>
      </View>
    );
  },
);

const styles = StyleSheet.create({
  hidden: { display: 'none' },
  row: {
    flexDirection: 'row',
    alignItems: 'flex-end',
    gap: 6,
    paddingHorizontal: 8,
    paddingTop: 8,
  },
  iconButton: {
    width: 44,
    height: 44,
    alignItems: 'center',
    justifyContent: 'center',
  },
  field: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'flex-end',
    backgroundColor: colors.surfaceRaised,
    borderRadius: 22,
    minHeight: 44,
  },
  input: {
    flex: 1,
    color: colors.text,
    fontSize: 16,
    lineHeight: 22,
    paddingLeft: 16,
    paddingRight: 4,
    paddingTop: 11,
    paddingBottom: 11,
    minHeight: 44,
    maxHeight: MAX_INPUT_HEIGHT,
    textAlignVertical: 'center',
  },
  fieldButton: {
    width: 44,
    height: 44,
    alignItems: 'center',
    justifyContent: 'center',
  },
  round: {
    width: 44,
    height: 44,
    borderRadius: 22,
    alignItems: 'center',
    justifyContent: 'center',
  },
  camera: { backgroundColor: colors.surfaceRaised },
  send: { backgroundColor: colors.primary },
  sendDisabled: { backgroundColor: colors.surfaceRaised },
  reply: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
    marginHorizontal: 12,
    marginTop: 8,
    paddingLeft: 12,
    paddingVertical: 4,
    borderRadius: 12,
    backgroundColor: colors.surface,
    borderLeftWidth: 3,
    borderLeftColor: colors.primary,
  },
  replyThumb: { width: 36, height: 36, borderRadius: 7 },
  replyBody: { flex: 1 },
  replyLabel: { color: '#7fd18a', fontSize: 13, fontWeight: '600' },
  replyText: { color: colors.textMuted, fontSize: 14, marginTop: 1 },
  pasteRow: { flexDirection: 'row', paddingHorizontal: 12, paddingTop: 8 },
  pasteChip: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    paddingHorizontal: 14,
    height: 38,
    borderRadius: 19,
    backgroundColor: colors.primarySoft,
  },
  pasteText: { color: colors.text, fontSize: 14, fontWeight: '600' },
});
