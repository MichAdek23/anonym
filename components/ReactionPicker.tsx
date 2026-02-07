import { View, Text, TouchableOpacity, StyleSheet, Modal, ScrollView } from 'react-native';

interface ReactionPickerProps {
  visible: boolean;
  onSelectReaction: (emoji: string) => void;
  onClose: () => void;
}

const REACTIONS = ['👍', '❤️', '😂', '😮', '😢', '🙏', '🔥', '👏', '🎉', '💯', '✅', '⭐'];

export function ReactionPicker({ visible, onSelectReaction, onClose }: ReactionPickerProps) {
  return (
    <Modal
      visible={visible}
      transparent
      animationType="fade"
      onRequestClose={onClose}>
      <TouchableOpacity
        style={styles.backdrop}
        activeOpacity={1}
        onPress={onClose}>
        <View style={styles.container}>
          <ScrollView
            horizontal
            showsHorizontalScrollIndicator={false}
            contentContainerStyle={styles.scrollContent}>
            {REACTIONS.map((emoji) => (
              <TouchableOpacity
                key={emoji}
                style={styles.emojiButton}
                onPress={() => {
                  onSelectReaction(emoji);
                  onClose();
                }}>
                <Text style={styles.emoji} allowFontScaling={false}>
                  {emoji}
                </Text>
              </TouchableOpacity>
            ))}
          </ScrollView>
        </View>
      </TouchableOpacity>
    </Modal>
  );
}

const styles = StyleSheet.create({
  backdrop: {
    flex: 1,
    backgroundColor: 'rgba(0, 0, 0, 0.5)',
    justifyContent: 'center',
    alignItems: 'center',
  },
  container: {
    backgroundColor: '#1a1a1a',
    borderRadius: 30,
    padding: 8,
    borderWidth: 1,
    borderColor: '#333',
    maxWidth: '90%',
  },
  scrollContent: {
    flexDirection: 'row',
    gap: 4,
    paddingHorizontal: 4,
  },
  emojiButton: {
    width: 50,
    height: 50,
    justifyContent: 'center',
    alignItems: 'center',
    borderRadius: 25,
  },
  emoji: {
    fontSize: 28,
    includeFontPadding: false,
    textAlignVertical: 'center',
  },
});
