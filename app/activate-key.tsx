import {
  View,
  Text,
  StyleSheet,
  TouchableOpacity,
  TextInput,
  ActivityIndicator,
  Platform,
  Modal,
  ScrollView,
} from 'react-native';
import { useState } from 'react';
import { useRouter } from 'expo-router';
import { Toast } from '@/lib/toast';
import { ProductKeyService } from '@/lib/productKeyService';
import { SubscriptionService } from '@/lib/subscriptionService';
import { ArrowLeft, Key, Mail, X, Check } from 'lucide-react-native';

export default function ActivateKeyScreen() {
  const router = useRouter();
  const [keyInput, setKeyInput] = useState('');
  const [loading, setLoading] = useState(false);
  const [showRecovery, setShowRecovery] = useState(false);
  const [recoveryEmail, setRecoveryEmail] = useState('');
  const [recoveryLoading, setRecoveryLoading] = useState(false);
  const [recoveredKeys, setRecoveredKeys] = useState<
    Array<{ maskedKey: string; fullKey: string; expiresAt: string; isActive: boolean }>
  >([]);
  const [showRecoveredKeys, setShowRecoveredKeys] = useState(false);

  const formatInput = (text: string) => {
    const clean = text.replace(/[^A-Za-z0-9]/g, '').toUpperCase().slice(0, 16);
    const parts: string[] = [];
    for (let i = 0; i < clean.length; i += 4) {
      parts.push(clean.slice(i, i + 4));
    }
    return parts.join('-');
  };

  const handleKeyChange = (text: string) => {
    setKeyInput(formatInput(text));
  };

  const handleActivate = async () => {
    const clean = keyInput.replace(/-/g, '');
    if (clean.length !== 16) {
      Toast.show('Invalid Key', 'Please enter a valid 16-character product key');
      return;
    }

    setLoading(true);
    const result = await ProductKeyService.activateKey(clean);
    setLoading(false);

    if (result.success) {
      await SubscriptionService.clearCache();
      Toast.show('Key Activated', 'Premium features are now active on this device.');
      router.replace('/(tabs)/settings');
    } else {
      Toast.show('Activation Failed', result.error || 'Could not activate this key.');
    }
  };

  const handleRecover = async () => {
    if (!recoveryEmail.trim()) {
      Toast.show('Email Required', 'Please enter the email used during purchase');
      return;
    }

    const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
    if (!emailRegex.test(recoveryEmail)) {
      Toast.show('Invalid Email', 'Please enter a valid email address');
      return;
    }

    setRecoveryLoading(true);
    const result = await ProductKeyService.recoverKeys(recoveryEmail.trim());
    setRecoveryLoading(false);

    if (result.success && result.keys && result.keys.length > 0) {
      setRecoveredKeys(result.keys);
      setShowRecovery(false);
      setShowRecoveredKeys(true);
    } else {
      Toast.show('Not Found', result.error || 'No keys found for this email.');
    }
  };

  const handleUseRecoveredKey = (fullKey: string) => {
    setKeyInput(formatInput(fullKey));
    setShowRecoveredKeys(false);
  };

  return (
    <View style={styles.container}>
      <View style={styles.header}>
        <TouchableOpacity onPress={() => router.back()} style={styles.backButton}>
          <ArrowLeft size={24} color="#fff" />
        </TouchableOpacity>
        <Text style={styles.headerTitle}>Activate Product Key</Text>
        <View style={{ width: 24 }} />
      </View>

      <ScrollView style={styles.content} contentContainerStyle={styles.contentInner}>
        <View style={styles.iconContainer}>
          <Key size={48} color="#4CAF50" />
        </View>

        <Text style={styles.title}>Enter Your Product Key</Text>
        <Text style={styles.subtitle}>
          Enter the 16-character product key you received after purchase.
        </Text>

        <TextInput
          style={styles.keyInput}
          value={keyInput}
          onChangeText={handleKeyChange}
          placeholder="XXXX-XXXX-XXXX-XXXX"
          placeholderTextColor="#444"
          autoCapitalize="characters"
          autoCorrect={false}
          maxLength={19}
        />

        <TouchableOpacity
          style={[styles.activateButton, loading && styles.buttonDisabled]}
          onPress={handleActivate}
          disabled={loading}>
          {loading ? (
            <ActivityIndicator color="#fff" />
          ) : (
            <>
              <Check size={20} color="#fff" />
              <Text style={styles.activateButtonText}>Activate Key</Text>
            </>
          )}
        </TouchableOpacity>

        <View style={styles.divider}>
          <View style={styles.dividerLine} />
          <Text style={styles.dividerText}>OR</Text>
          <View style={styles.dividerLine} />
        </View>

        <TouchableOpacity
          style={styles.recoveryButton}
          onPress={() => setShowRecovery(true)}>
          <Mail size={20} color="#4CAF50" />
          <Text style={styles.recoveryButtonText}>Recover key by email</Text>
        </TouchableOpacity>

        <Text style={styles.infoText}>
          Your product key can only be active on one device at a time.
          If you need to switch devices, deactivate the key in Settings on
          your current device first.
        </Text>
      </ScrollView>

      <Modal
        visible={showRecovery}
        transparent
        animationType="fade"
        onRequestClose={() => setShowRecovery(false)}>
        <View style={styles.modalOverlay}>
          <View style={styles.modal}>
            <View style={styles.modalHeader}>
              <Text style={styles.modalTitle}>Recover Product Key</Text>
              <TouchableOpacity onPress={() => setShowRecovery(false)}>
                <X size={24} color="#fff" />
              </TouchableOpacity>
            </View>
            <Text style={styles.modalDescription}>
              Enter the email you used when purchasing premium.
            </Text>
            <TextInput
              style={styles.emailInput}
              placeholder="your@email.com"
              placeholderTextColor="#666"
              value={recoveryEmail}
              onChangeText={setRecoveryEmail}
              keyboardType="email-address"
              autoCapitalize="none"
              autoCorrect={false}
            />
            <TouchableOpacity
              style={[styles.modalButton, recoveryLoading && styles.buttonDisabled]}
              onPress={handleRecover}
              disabled={recoveryLoading}>
              {recoveryLoading ? (
                <ActivityIndicator color="#fff" />
              ) : (
                <Text style={styles.modalButtonText}>Find My Keys</Text>
              )}
            </TouchableOpacity>
          </View>
        </View>
      </Modal>

      <Modal
        visible={showRecoveredKeys}
        transparent
        animationType="fade"
        onRequestClose={() => setShowRecoveredKeys(false)}>
        <View style={styles.modalOverlay}>
          <View style={styles.modal}>
            <View style={styles.modalHeader}>
              <Text style={styles.modalTitle}>Your Product Keys</Text>
              <TouchableOpacity onPress={() => setShowRecoveredKeys(false)}>
                <X size={24} color="#fff" />
              </TouchableOpacity>
            </View>
            <ScrollView style={styles.keysList}>
              {recoveredKeys.map((key, index) => {
                const expiryDate = new Date(key.expiresAt);
                const isExpired = expiryDate < new Date();
                return (
                  <View key={index} style={styles.recoveredKeyItem}>
                    <Text style={styles.recoveredKeyValue} selectable>
                      {formatInput(key.fullKey)}
                    </Text>
                    <View style={styles.recoveredKeyMeta}>
                      <Text
                        style={[
                          styles.recoveredKeyStatus,
                          isExpired && styles.expiredText,
                        ]}>
                        {isExpired
                          ? 'Expired'
                          : key.isActive
                            ? 'Active on another device'
                            : 'Available'}
                      </Text>
                      <Text style={styles.recoveredKeyExpiry}>
                        Expires: {expiryDate.toLocaleDateString()}
                      </Text>
                    </View>
                    {!isExpired && (
                      <TouchableOpacity
                        style={styles.useKeyButton}
                        onPress={() => handleUseRecoveredKey(key.fullKey)}>
                        <Text style={styles.useKeyButtonText}>Use this key</Text>
                      </TouchableOpacity>
                    )}
                  </View>
                );
              })}
            </ScrollView>
          </View>
        </View>
      </Modal>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: '#0a0a0a',
  },
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    padding: 16,
    backgroundColor: '#1a1a1a',
    borderBottomWidth: 1,
    borderBottomColor: '#333',
    paddingTop: 50,
  },
  backButton: {
    padding: 4,
  },
  headerTitle: {
    fontSize: 18,
    fontWeight: '600',
    color: '#fff',
  },
  content: {
    flex: 1,
  },
  contentInner: {
    padding: 24,
    alignItems: 'center',
  },
  iconContainer: {
    width: 96,
    height: 96,
    borderRadius: 48,
    backgroundColor: 'rgba(76, 175, 80, 0.12)',
    justifyContent: 'center',
    alignItems: 'center',
    marginBottom: 24,
    marginTop: 20,
  },
  title: {
    fontSize: 24,
    fontWeight: 'bold',
    color: '#fff',
    marginBottom: 8,
    textAlign: 'center',
  },
  subtitle: {
    fontSize: 15,
    color: '#888',
    textAlign: 'center',
    lineHeight: 22,
    marginBottom: 32,
    maxWidth: 320,
  },
  keyInput: {
    backgroundColor: '#1a1a1a',
    borderWidth: 2,
    borderColor: '#333',
    borderRadius: 12,
    padding: 18,
    fontSize: 22,
    color: '#fff',
    textAlign: 'center',
    letterSpacing: 3,
    width: '100%',
    maxWidth: 360,
    fontFamily: Platform.OS === 'web' ? 'monospace' : undefined,
    marginBottom: 20,
  },
  activateButton: {
    flexDirection: 'row',
    backgroundColor: '#4CAF50',
    padding: 16,
    borderRadius: 12,
    alignItems: 'center',
    justifyContent: 'center',
    gap: 8,
    width: '100%',
    maxWidth: 360,
  },
  buttonDisabled: {
    opacity: 0.6,
  },
  activateButtonText: {
    fontSize: 17,
    fontWeight: '600',
    color: '#fff',
  },
  divider: {
    flexDirection: 'row',
    alignItems: 'center',
    marginVertical: 28,
    width: '100%',
    maxWidth: 360,
  },
  dividerLine: {
    flex: 1,
    height: 1,
    backgroundColor: '#333',
  },
  dividerText: {
    color: '#666',
    marginHorizontal: 16,
    fontSize: 14,
  },
  recoveryButton: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 8,
    padding: 16,
    borderWidth: 1,
    borderColor: '#333',
    borderRadius: 12,
    width: '100%',
    maxWidth: 360,
    backgroundColor: '#1a1a1a',
  },
  recoveryButtonText: {
    fontSize: 16,
    color: '#4CAF50',
    fontWeight: '500',
  },
  infoText: {
    fontSize: 13,
    color: '#666',
    textAlign: 'center',
    lineHeight: 18,
    marginTop: 28,
    maxWidth: 320,
  },
  modalOverlay: {
    flex: 1,
    backgroundColor: 'rgba(0, 0, 0, 0.8)',
    justifyContent: 'center',
    alignItems: 'center',
    padding: 20,
  },
  modal: {
    backgroundColor: '#1a1a1a',
    borderRadius: 16,
    padding: 24,
    width: '100%',
    maxWidth: 400,
    borderWidth: 1,
    borderColor: '#333',
    maxHeight: '80%',
  },
  modalHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 16,
  },
  modalTitle: {
    fontSize: 20,
    fontWeight: 'bold',
    color: '#fff',
  },
  modalDescription: {
    fontSize: 14,
    color: '#888',
    marginBottom: 20,
    lineHeight: 20,
  },
  emailInput: {
    backgroundColor: '#0a0a0a',
    borderWidth: 1,
    borderColor: '#333',
    borderRadius: 8,
    padding: 16,
    fontSize: 16,
    color: '#fff',
    marginBottom: 20,
  },
  modalButton: {
    backgroundColor: '#4CAF50',
    padding: 16,
    borderRadius: 8,
    alignItems: 'center',
  },
  modalButtonText: {
    fontSize: 16,
    fontWeight: '600',
    color: '#fff',
  },
  keysList: {
    maxHeight: 300,
  },
  recoveredKeyItem: {
    backgroundColor: '#0a0a0a',
    borderRadius: 12,
    padding: 16,
    marginBottom: 12,
    borderWidth: 1,
    borderColor: '#333',
  },
  recoveredKeyValue: {
    fontSize: 18,
    fontWeight: 'bold',
    color: '#4CAF50',
    letterSpacing: 2,
    textAlign: 'center',
    marginBottom: 8,
    fontFamily: Platform.OS === 'web' ? 'monospace' : undefined,
  },
  recoveredKeyMeta: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    marginBottom: 12,
  },
  recoveredKeyStatus: {
    fontSize: 12,
    color: '#4CAF50',
    fontWeight: '600',
  },
  expiredText: {
    color: '#f44336',
  },
  recoveredKeyExpiry: {
    fontSize: 12,
    color: '#888',
  },
  useKeyButton: {
    backgroundColor: '#4CAF50',
    padding: 10,
    borderRadius: 8,
    alignItems: 'center',
  },
  useKeyButtonText: {
    fontSize: 14,
    fontWeight: '600',
    color: '#fff',
  },
});
