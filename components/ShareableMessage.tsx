import {
  View,
  Text,
  TouchableOpacity,
  StyleSheet,
  Modal,
  Alert,
  Platform,
} from 'react-native';
import { useState, useRef } from 'react';
import { Share2, Smile } from 'lucide-react-native';
import { MessageScreenshotService } from '@/lib/messageScreenshot';
import { Message } from '@/types/database';

interface ShareableMessageProps {
  message: Message;
  isOwn: boolean;
  children: React.ReactNode;
  onReaction: (messageId: string) => void;
}

export function ShareableMessage({
  message,
  isOwn,
  children,
  onReaction,
}: ShareableMessageProps) {
  const [menuVisible, setMenuVisible] = useState(false);
  const [sharing, setSharing] = useState(false);
  const messageRef = useRef<View>(null);

  const handleLongPress = () => {
    setMenuVisible(true);
  };

  const handleShareAsImage = async () => {
    setMenuVisible(false);

    if (Platform.OS === 'web') {
      Alert.alert(
        'Not Available',
        'Screenshot sharing is not available on web. Please use the mobile app.'
      );
      return;
    }

    try {
      setSharing(true);

      if (messageRef.current) {
        await MessageScreenshotService.captureAndShareMessage(messageRef.current);
      }
    } catch (error) {
      Alert.alert('Error', 'Failed to share message as image');
      console.error('Share error:', error);
    } finally {
      setSharing(false);
    }
  };

  const handleReactionPress = () => {
    setMenuVisible(false);
    onReaction(message.id);
  };

  return (
    <>
      <View ref={messageRef} collapsable={false}>
        <TouchableOpacity
          activeOpacity={1}
          onLongPress={handleLongPress}
          delayLongPress={500}>
          {children}
        </TouchableOpacity>
      </View>

      <Modal
        visible={menuVisible}
        transparent
        animationType="fade"
        onRequestClose={() => setMenuVisible(false)}>
        <TouchableOpacity
          style={styles.modalOverlay}
          activeOpacity={1}
          onPress={() => setMenuVisible(false)}>
          <View style={styles.menuContainer}>
            <TouchableOpacity
              style={styles.menuItem}
              onPress={handleReactionPress}>
              <Smile size={20} color="#4CAF50" />
              <Text style={styles.menuItemText}>Add Reaction</Text>
            </TouchableOpacity>

            <View style={styles.menuDivider} />

            <TouchableOpacity
              style={styles.menuItem}
              onPress={handleShareAsImage}
              disabled={sharing}>
              <Share2 size={20} color="#4CAF50" />
              <Text style={styles.menuItemText}>
                {sharing ? 'Preparing...' : 'Share as Image'}
              </Text>
            </TouchableOpacity>
          </View>
        </TouchableOpacity>
      </Modal>
    </>
  );
}

const styles = StyleSheet.create({
  modalOverlay: {
    flex: 1,
    backgroundColor: 'rgba(0, 0, 0, 0.7)',
    justifyContent: 'center',
    alignItems: 'center',
  },
  menuContainer: {
    backgroundColor: '#1a1a1a',
    borderRadius: 12,
    minWidth: 200,
    padding: 8,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.3,
    shadowRadius: 8,
    elevation: 8,
  },
  menuItem: {
    flexDirection: 'row',
    alignItems: 'center',
    padding: 16,
    gap: 12,
  },
  menuItemText: {
    color: '#fff',
    fontSize: 16,
    fontWeight: '500',
  },
  menuDivider: {
    height: 1,
    backgroundColor: '#333',
    marginVertical: 4,
  },
});
