import { View, Text, TouchableOpacity, StyleSheet, Modal } from 'react-native';
import { Camera, Image as ImageIcon, Video, Smile, Gift } from 'lucide-react-native';

interface MediaPickerModalProps {
  visible: boolean;
  onClose: () => void;
  onCameraPhoto: () => void;
  onCameraVideo: () => void;
  onGalleryImage: () => void;
  onGalleryVideo: () => void;
  onSticker: () => void;
  onGif: () => void;
}

export function MediaPickerModal({
  visible,
  onClose,
  onCameraPhoto,
  onCameraVideo,
  onGalleryImage,
  onGalleryVideo,
  onSticker,
  onGif,
}: MediaPickerModalProps) {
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
            <Text style={styles.title}>Choose Media</Text>
            <TouchableOpacity onPress={onClose}>
              <Text style={styles.closeButton}>✕</Text>
            </TouchableOpacity>
          </View>

          <View style={styles.optionsContainer}>
            <TouchableOpacity style={styles.option} onPress={onCameraPhoto}>
              <View style={styles.iconContainer}>
                <Camera size={28} color="#4CAF50" />
              </View>
              <Text style={styles.optionText}>Camera Photo</Text>
            </TouchableOpacity>

            <TouchableOpacity style={styles.option} onPress={onCameraVideo}>
              <View style={styles.iconContainer}>
                <Video size={28} color="#4CAF50" />
              </View>
              <Text style={styles.optionText}>Camera Video</Text>
            </TouchableOpacity>

            <TouchableOpacity style={styles.option} onPress={onGalleryImage}>
              <View style={styles.iconContainer}>
                <ImageIcon size={28} color="#4CAF50" />
              </View>
              <Text style={styles.optionText}>Gallery Photo</Text>
            </TouchableOpacity>

            <TouchableOpacity style={styles.option} onPress={onGalleryVideo}>
              <View style={styles.iconContainer}>
                <Video size={28} color="#4CAF50" />
              </View>
              <Text style={styles.optionText}>Gallery Video</Text>
            </TouchableOpacity>

            <TouchableOpacity style={styles.option} onPress={onSticker}>
              <View style={styles.iconContainer}>
                <Smile size={28} color="#4CAF50" />
              </View>
              <Text style={styles.optionText}>Sticker</Text>
            </TouchableOpacity>

            <TouchableOpacity style={styles.option} onPress={onGif}>
              <View style={styles.iconContainer}>
                <Gift size={28} color="#4CAF50" />
              </View>
              <Text style={styles.optionText}>GIF</Text>
            </TouchableOpacity>
          </View>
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
    paddingBottom: 40,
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
  optionsContainer: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    padding: 20,
    gap: 16,
  },
  option: {
    width: '30%',
    alignItems: 'center',
    gap: 8,
  },
  iconContainer: {
    width: 60,
    height: 60,
    borderRadius: 30,
    backgroundColor: 'rgba(76, 175, 80, 0.1)',
    justifyContent: 'center',
    alignItems: 'center',
    borderWidth: 2,
    borderColor: '#4CAF50',
  },
  optionText: {
    color: '#fff',
    fontSize: 12,
    textAlign: 'center',
  },
});
