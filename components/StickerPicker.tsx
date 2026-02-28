import { View, Text, TouchableOpacity, StyleSheet, Modal, ScrollView } from 'react-native';

interface StickerPickerProps {
  visible: boolean;
  onClose: () => void;
  onSelectSticker: (sticker: string) => void;
}

const STICKERS = [
  '👍', '❤️', '😂', '😍', '🔥', '🎉',
  '👏', '💯', '🙌', '✨', '⭐', '💪',
  '🤔', '😎', '🤗', '😊', '🥳', '😜',
  '🙏', '👌', '💖', '💝', '🎊', '🌟',
  '🚀', '⚡', '🌈', '☀️', '🌙', '💫',
  '🎯', '🏆', '🎁', '🎈', '🎀', '💎',
];

export function StickerPicker({
  visible,
  onClose,
  onSelectSticker,
}: StickerPickerProps) {
  const handleSelect = (sticker: string) => {
    onSelectSticker(sticker);
    onClose();
  };

  return (
    <Modal
      visible={visible}
      transparent
      animationType="slide"
      onRequestClose={onClose}>
      <TouchableOpacity
        style={styles.overlay}
        activeOpacity={1}
        onPress={onClose}>
        <View style={styles.container}>
          <View style={styles.header}>
            <Text style={styles.title}>Choose a Sticker</Text>
            <TouchableOpacity onPress={onClose}>
              <Text style={styles.closeButton}>✕</Text>
            </TouchableOpacity>
          </View>

          <ScrollView style={styles.scrollView} showsVerticalScrollIndicator={false}>
            <View style={styles.stickersContainer}>
              {STICKERS.map((sticker, index) => (
                <TouchableOpacity
                  key={index}
                  style={styles.stickerButton}
                  onPress={() => handleSelect(sticker)}>
                  <Text style={styles.stickerText}>{sticker}</Text>
                </TouchableOpacity>
              ))}
            </View>
          </ScrollView>
        </View>
      </TouchableOpacity>
    </Modal>
  );
}

const styles = StyleSheet.create({
  overlay: {
    flex: 1,
    backgroundColor: 'rgba(0, 0, 0, 0.7)',
    justifyContent: 'flex-end',
  },
  container: {
    backgroundColor: '#1a1a1a',
    borderTopLeftRadius: 20,
    borderTopRightRadius: 20,
    maxHeight: '60%',
  },
  header: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    padding: 20,
    borderBottomWidth: 1,
    borderBottomColor: '#333',
  },
  title: {
    fontSize: 18,
    fontWeight: '600',
    color: '#fff',
  },
  closeButton: {
    fontSize: 24,
    color: '#fff',
    paddingHorizontal: 8,
  },
  scrollView: {
    paddingBottom: 40,
  },
  stickersContainer: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    padding: 20,
    gap: 12,
  },
  stickerButton: {
    width: 60,
    height: 60,
    justifyContent: 'center',
    alignItems: 'center',
    backgroundColor: '#0a0a0a',
    borderRadius: 12,
    borderWidth: 1,
    borderColor: '#333',
  },
  stickerText: {
    fontSize: 32,
  },
});
