import {
  View,
  Text,
  TouchableOpacity,
  StyleSheet,
  Modal,
  Platform,
} from 'react-native';
import { useState, useRef, forwardRef, useImperativeHandle } from 'react';
import { Toast } from '@/lib/toast';
import { Share2, Smile } from 'lucide-react-native';
import { captureRef } from 'react-native-view-shot';
import * as Sharing from 'expo-sharing';
import { Message } from '@/types/database';
import { ScreenshotWrapper } from './ScreenshotWrapper';
import { MessageContent } from './MessageContent';

interface ShareableMessageProps {
  message: Message;
  isOwn: boolean;
  children: React.ReactNode;
  onReaction: (messageId: string) => void;
  groupedReactions?: Record<string, any[]>;
  onReactionSelect?: (messageId: string, emoji: string) => void;
  onMediaPress?: () => void;
}

export interface ShareableMessageHandle {
  triggerShare: () => void;
}

export const ShareableMessage = forwardRef<ShareableMessageHandle, ShareableMessageProps>(function ShareableMessage({
  message,
  isOwn,
  children,
  onReaction,
  groupedReactions,
  onReactionSelect,
  onMediaPress,
}, ref) {
  const [menuVisible, setMenuVisible] = useState(false);
  const [sharing, setSharing] = useState(false);
  const screenshotRef = useRef<View>(null);
  const [captureMode, setCaptureMode] = useState(false);
  const [mediaReady, setMediaReady] = useState(false);
  const [showWebTooltip, setShowWebTooltip] = useState(false);

  useImperativeHandle(ref, () => ({
    triggerShare: () => handleShareAsImage(),
  }));

  const handleLongPress = () => {
    setMenuVisible(true);
  };

  const handleShareAsImage = async () => {
    if (Platform.OS === 'web') {
      setShowWebTooltip(true);
      setTimeout(() => setShowWebTooltip(false), 3000);
      return;
    }

    setMenuVisible(false);

    try {
      setSharing(true);
      setMediaReady(false);
      setCaptureMode(true);

      const hasMedia = message.media_url && message.media_type;

      if (hasMedia) {
        await new Promise(resolve => {
          const checkInterval = setInterval(() => {
            if (mediaReady) {
              clearInterval(checkInterval);
              resolve(true);
            }
          }, 100);

          setTimeout(() => {
            clearInterval(checkInterval);
            resolve(true);
          }, 5000);
        });
      } else {
        await new Promise(resolve => setTimeout(resolve, 100));
      }

      if (screenshotRef.current) {
        const uri = await captureRef(screenshotRef.current, {
          format: 'png',
          quality: 1,
          result: 'tmpfile',
        });

        const isAvailable = await Sharing.isAvailableAsync();
        if (isAvailable) {
          await Sharing.shareAsync(uri, {
            mimeType: 'image/png',
            dialogTitle: 'Share Message',
          });
        }
      }
    } catch (error) {
      Toast.show('Error', 'Failed to share message as image');
      console.error('Share error:', error);
    } finally {
      setCaptureMode(false);
      setSharing(false);
      setMediaReady(false);
    }
  };

  const handleReactionPress = () => {
    setMenuVisible(false);
    onReaction(message.id);
  };

  return (
    <>
      <TouchableOpacity
        activeOpacity={1}
        onLongPress={handleLongPress}
        delayLongPress={500}
        collapsable={false}>
        {children}
      </TouchableOpacity>

      {captureMode && (
        <View
          style={styles.offscreenContainer}
          collapsable={false}>
          <View ref={screenshotRef} collapsable={false}>
            <ScreenshotWrapper>
              <MessageContent
                message={message}
                isOwn={isOwn}
                groupedReactions={groupedReactions}
                onReactionSelect={onReactionSelect}
                onMediaPress={onMediaPress}
                neutral={true}
                onMediaLoaded={() => setMediaReady(true)}
              />
            </ScreenshotWrapper>
          </View>
        </View>
      )}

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

            <View>
              {showWebTooltip && (
                <View style={styles.webTooltip}>
                  <Text style={styles.webTooltipText}>Download the app to share as image</Text>
                </View>
              )}
              <TouchableOpacity
                style={styles.menuItem}
                onPress={handleShareAsImage}
                disabled={sharing}>
                <Share2 size={20} color={Platform.OS === 'web' ? '#666' : '#4CAF50'} />
                <Text style={[styles.menuItemText, Platform.OS === 'web' && styles.menuItemTextDisabled]}>
                  {sharing ? 'Preparing...' : 'Share as Image'}
                </Text>
              </TouchableOpacity>
            </View>
          </View>
        </TouchableOpacity>
      </Modal>
    </>
  );
});

const styles = StyleSheet.create({
  offscreenContainer: {
    position: 'absolute',
    left: -9999,
    top: -9999,
    opacity: 0,
  },
  neutralMessage: {
    backgroundColor: '#2a2a2a',
  },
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
  menuItemTextDisabled: {
    color: '#666',
  },
  menuDivider: {
    height: 1,
    backgroundColor: '#333',
    marginVertical: 4,
  },
  webTooltip: {
    backgroundColor: '#0a0a0a',
    borderRadius: 8,
    paddingHorizontal: 12,
    paddingVertical: 8,
    borderWidth: 1,
    borderColor: '#333',
    marginHorizontal: 8,
    marginBottom: 4,
  },
  webTooltipText: {
    color: '#ccc',
    fontSize: 12,
    textAlign: 'center',
  },
});
