import { View, Text, TouchableOpacity, Modal, StyleSheet, Share } from 'react-native';
import { Toast } from '@/lib/toast';
import QRCode from 'react-native-qrcode-svg';
import * as Clipboard from 'expo-clipboard';
import { X, Copy, Share2 } from 'lucide-react-native';

interface QRCodeModalProps {
  visible: boolean;
  onClose: () => void;
  roomCode: string;
  joinUrl: string;
}

export function QRCodeModal({ visible, onClose, roomCode, joinUrl }: QRCodeModalProps) {
  const handleCopy = async () => {
    await Clipboard.setStringAsync(joinUrl);
    Toast.show('Copied!', 'Join link copied to clipboard');
  };

  const handleShare = async () => {
    const shareText = `Join my anonymous chat!\n\nRoom Code: ${roomCode}\n\nLink: ${joinUrl}`;
    try {
      await Share.share({ message: shareText, url: joinUrl });
    } catch {
      await handleCopy();
    }
  };

  return (
    <Modal visible={visible} transparent animationType="fade" onRequestClose={onClose}>
      <TouchableOpacity style={styles.overlay} activeOpacity={1} onPress={onClose}>
        <TouchableOpacity activeOpacity={1} style={styles.card}>
          <TouchableOpacity style={styles.closeBtn} onPress={onClose}>
            <X size={20} color="#888" />
          </TouchableOpacity>

          <Text style={styles.title}>Invite to Room</Text>
          <Text style={styles.subtitle}>Scan this QR code to join</Text>

          <View style={styles.qrContainer}>
            <QRCode
              value={joinUrl}
              size={200}
              color="#1a1a1a"
              backgroundColor="#ffffff"
              logo={undefined}
              logoSize={40}
              logoBackgroundColor="transparent"
            />
          </View>

          <View style={styles.codeRow}>
            <Text style={styles.codeLabel}>Room Code</Text>
            <Text style={styles.codeValue}>{roomCode}</Text>
          </View>

          <View style={styles.actions}>
            <TouchableOpacity style={styles.actionBtn} onPress={handleCopy}>
              <Copy size={18} color="#4CAF50" />
              <Text style={styles.actionText}>Copy Link</Text>
            </TouchableOpacity>
            <View style={styles.divider} />
            <TouchableOpacity style={styles.actionBtn} onPress={handleShare}>
              <Share2 size={18} color="#4CAF50" />
              <Text style={styles.actionText}>Share</Text>
            </TouchableOpacity>
          </View>
        </TouchableOpacity>
      </TouchableOpacity>
    </Modal>
  );
}

const styles = StyleSheet.create({
  overlay: {
    flex: 1,
    backgroundColor: 'rgba(0,0,0,0.7)',
    justifyContent: 'center',
    alignItems: 'center',
  },
  card: {
    backgroundColor: '#1e1e1e',
    borderRadius: 20,
    padding: 28,
    width: 300,
    alignItems: 'center',
    position: 'relative',
  },
  closeBtn: {
    position: 'absolute',
    top: 14,
    right: 14,
    padding: 4,
  },
  title: {
    color: '#ffffff',
    fontSize: 18,
    fontWeight: '700',
    marginBottom: 4,
  },
  subtitle: {
    color: '#888',
    fontSize: 13,
    marginBottom: 24,
  },
  qrContainer: {
    backgroundColor: '#ffffff',
    borderRadius: 16,
    padding: 16,
    marginBottom: 20,
    shadowColor: '#4CAF50',
    shadowOffset: { width: 0, height: 0 },
    shadowOpacity: 0.2,
    shadowRadius: 12,
    elevation: 6,
  },
  codeRow: {
    alignItems: 'center',
    marginBottom: 24,
  },
  codeLabel: {
    color: '#666',
    fontSize: 11,
    textTransform: 'uppercase',
    letterSpacing: 1,
    marginBottom: 4,
  },
  codeValue: {
    color: '#4CAF50',
    fontSize: 26,
    fontWeight: '800',
    letterSpacing: 4,
  },
  actions: {
    flexDirection: 'row',
    width: '100%',
    backgroundColor: '#2a2a2a',
    borderRadius: 12,
    overflow: 'hidden',
  },
  actionBtn: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    paddingVertical: 12,
    gap: 6,
  },
  actionText: {
    color: '#4CAF50',
    fontSize: 14,
    fontWeight: '600',
  },
  divider: {
    width: 1,
    backgroundColor: '#333',
  },
});
