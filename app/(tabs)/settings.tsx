import {
  View,
  Text,
  StyleSheet,
  TouchableOpacity,
  ScrollView,
  Platform,
  ActivityIndicator,
  Image,
} from 'react-native';
import { useState, useCallback } from 'react';
import { useFocusEffect } from 'expo-router';
import { useScreenshotProtection } from '@/hooks/useScreenshotProtection';
import { SubscriptionService } from '@/lib/subscriptionService';
import { ProductKeyService } from '@/lib/productKeyService';
import {
  Crown,
  Shield,
  Key,
  Info,
  FileText,
  Lock,
  Scale,
  LogOut,
  Calendar,
} from 'lucide-react-native';
import { useRouter } from 'expo-router';
import { Toast } from '@/lib/toast';
import { LinearGradient } from 'expo-linear-gradient';

export default function SettingsScreen() {
  const [hasSubscription, setHasSubscription] = useState(false);
  const [loading, setLoading] = useState(true);
  const [productKey, setProductKey] = useState<string | null>(null);
  const [expiresAt, setExpiresAt] = useState<string | null>(null);
  const [deactivating, setDeactivating] = useState(false);
  const router = useRouter();

  const checkSubscription = useCallback(async () => {
    setLoading(true);
    const status = await SubscriptionService.hasActiveSubscription();
    setHasSubscription(status);

    const activation = await ProductKeyService.getCachedActivation();
    if (activation) {
      setProductKey(activation.productKey);
      setExpiresAt(activation.expiresAt);
    } else {
      setProductKey(null);
      setExpiresAt(null);
    }

    setLoading(false);
  }, []);

  useFocusEffect(
    useCallback(() => {
      checkSubscription();
    }, [checkSubscription])
  );

  useScreenshotProtection();

  const formatProductKey = (key: string): string => {
    const clean = key.replace(/-/g, '');
    if (clean.length !== 16) return key;
    return `${clean.slice(0, 4)}-${clean.slice(4, 8)}-${clean.slice(8, 12)}-${clean.slice(12, 16)}`;
  };

  const handleDeactivate = async () => {
    if (Platform.OS === 'web') {
      if (!window.confirm('Deactivate your product key from this device? You can re-activate it on another device.')) {
        return;
      }
    }

    setDeactivating(true);
    const success = await ProductKeyService.deactivateKey();
    if (success) {
      await SubscriptionService.clearCache();
      setHasSubscription(false);
      setProductKey(null);
      setExpiresAt(null);
      Toast.show('Key Deactivated', 'Your product key has been deactivated from this device.');
    } else {
      Toast.show('Error', 'Failed to deactivate. Please try again.');
    }
    setDeactivating(false);
  };

  const handleUpgrade = () => {
    router.push('/payment');
  };

  const handleActivateKey = () => {
    router.push('/activate-key');
  };

  const getDaysRemaining = (): number | null => {
    if (!expiresAt) return null;
    const diff = new Date(expiresAt).getTime() - Date.now();
    return Math.max(0, Math.ceil(diff / (1000 * 60 * 60 * 24)));
  };

  const daysRemaining = getDaysRemaining();

  return (
    <ScrollView style={styles.container} showsVerticalScrollIndicator={false}>
      <View style={styles.content}>
        <View style={styles.header}>
          <LinearGradient
            colors={['#6366f1', '#a855f7']}
            start={{ x: 0, y: 0 }}
            end={{ x: 1, y: 0 }}
            style={styles.headerGradient}
          />
          <Text style={styles.title}>Settings</Text>
        </View>

        {hasSubscription && productKey ? (
          <View style={styles.premiumCard}>
            <Crown size={32} color="#FFD700" />
            <Text style={styles.premiumTitle}>Premium Active</Text>
            <View style={styles.keyContainer}>
              <Text style={styles.keyLabel}>PRODUCT KEY</Text>
              <Text style={styles.keyValue} selectable>
                {formatProductKey(productKey)}
              </Text>
            </View>
            {daysRemaining !== null && (
              <View style={styles.expiryRow}>
                <Calendar size={14} color="#888" />
                <Text style={styles.expiryText}>
                  {daysRemaining > 0
                    ? `${daysRemaining} day${daysRemaining === 1 ? '' : 's'} remaining`
                    : 'Expires today'}
                </Text>
              </View>
            )}
            <TouchableOpacity
              style={styles.deactivateButton}
              onPress={handleDeactivate}
              disabled={deactivating}>
              {deactivating ? (
                <ActivityIndicator color="#f44336" size="small" />
              ) : (
                <>
                  <LogOut size={16} color="#f44336" />
                  <Text style={styles.deactivateText}>Deactivate from this device</Text>
                </>
              )}
            </TouchableOpacity>
          </View>
        ) : hasSubscription ? (
          <View style={styles.premiumCard}>
            <Crown size={32} color="#FFD700" />
            <Text style={styles.premiumTitle}>Premium Active</Text>
            <Text style={styles.premiumSubtext}>Legacy subscription</Text>
          </View>
        ) : (
          <View style={styles.upgradeCard}>
            <View style={styles.upgradeRow}>
              <Image source={require('@/assets/m.png')} style={styles.upgradeLogo} resizeMode="contain" />
              <Text style={styles.upgradeTitle}>Go Pro</Text>
            </View>
            <Text style={styles.upgradeDescription}>
              Get ad-free access, screenshot permissions, and a transferable product key for N5,000/year.
            </Text>
            <TouchableOpacity style={styles.upgradeButton} onPress={handleUpgrade}>
              <Text style={styles.upgradeButtonText}>Purchase Premium</Text>
            </TouchableOpacity>
            <TouchableOpacity style={styles.activateKeyLink} onPress={handleActivateKey}>
              <Key size={16} color="#4CAF50" />
              <Text style={styles.activateKeyLinkText}>Already have a product key?</Text>
            </TouchableOpacity>
          </View>
        )}

        <View style={styles.infoCard}>
          <Info size={24} color="#4CAF50" />
          <View style={styles.infoContent}>
            <Text style={styles.infoTitle}>About Manonym</Text>
            <Text style={styles.infoText}>
              Experience true privacy with our completely anonymous messaging platform.
              No phone numbers, no emails, no accounts required. Just pure, secure communication.
            </Text>
            <Text style={styles.infoText}>
              Every message is end-to-end encrypted and automatically expires based on your
              room settings. We never store personal information, and your identity remains
              completely protected.
            </Text>
            <Text style={styles.infoText}>
              Features include screenshot protection, screen recording blocking, and
              self-destructing messages to ensure maximum privacy.
            </Text>
          </View>
        </View>

        <View style={styles.section}>
          <Text style={styles.sectionTitle}>Privacy Features</Text>
          <View style={styles.privacyItem}>
            <Text style={styles.privacyLabel}>Screenshot Protection</Text>
            <View style={styles.featureStatus}>
              {hasSubscription ? (
                <>
                  <Crown size={16} color="#FFD700" />
                  <Text style={[styles.privacyValue, { color: '#FFD700' }]}>Premium - Disabled</Text>
                </>
              ) : (
                <Text style={styles.privacyValue}>Enabled</Text>
              )}
            </View>
          </View>
          <View style={styles.privacyItem}>
            <Text style={styles.privacyLabel}>Screen Recording Block</Text>
            <View style={styles.featureStatus}>
              {hasSubscription ? (
                <>
                  <Crown size={16} color="#FFD700" />
                  <Text style={[styles.privacyValue, { color: '#FFD700' }]}>Premium - Disabled</Text>
                </>
              ) : (
                <Text style={styles.privacyValue}>Enabled</Text>
              )}
            </View>
          </View>
          <View style={styles.privacyItem}>
            <Text style={styles.privacyLabel}>Anonymous Sessions</Text>
            <Text style={styles.privacyValue}>Active</Text>
          </View>
          {!hasSubscription && (
            <View style={styles.premiumHint}>
              <Crown size={18} color="#FFD700" />
              <Text style={styles.premiumHintText}>
                Upgrade to Premium to enable screenshots and screen recording
              </Text>
            </View>
          )}
        </View>

        <View style={styles.section}>
          <Text style={styles.sectionTitle}>Legal & Information</Text>
          <TouchableOpacity
            style={styles.legalItem}
            onPress={() => router.push('/legal/privacy')}>
            <View style={styles.legalItemLeft}>
              <Lock size={20} color="#4CAF50" />
              <Text style={styles.legalLabel}>Privacy Policy</Text>
            </View>
            <FileText size={20} color="#666" />
          </TouchableOpacity>
          <TouchableOpacity
            style={styles.legalItem}
            onPress={() => router.push('/legal/terms')}>
            <View style={styles.legalItemLeft}>
              <Scale size={20} color="#4CAF50" />
              <Text style={styles.legalLabel}>Terms of Service</Text>
            </View>
            <FileText size={20} color="#666" />
          </TouchableOpacity>
          <TouchableOpacity
            style={styles.legalItem}
            onPress={() => router.push('/legal/refund')}>
            <View style={styles.legalItemLeft}>
              <Shield size={20} color="#4CAF50" />
              <Text style={styles.legalLabel}>Refund Policy</Text>
            </View>
            <FileText size={20} color="#666" />
          </TouchableOpacity>
        </View>

        <Text style={styles.version}>Version 1.0.0</Text>
      </View>
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: '#0a0a0a',
  },
  content: {
    padding: 20,
  },
  header: {
    marginBottom: 24,
    paddingTop: 60,
    alignItems: 'center',
    position: 'relative',
  },
  headerGradient: {
    position: 'absolute',
    top: 0,
    left: -20,
    right: -20,
    height: 140,
    opacity: 0.15,
  },
  title: {
    fontSize: 28,
    fontWeight: '800',
    color: '#fff',
    letterSpacing: 1,
  },
  premiumCard: {
    backgroundColor: '#111',
    borderRadius: 24,
    padding: 24,
    alignItems: 'center',
    borderWidth: 1,
    borderColor: 'rgba(255, 215, 0, 0.4)',
    marginBottom: 24,
    shadowColor: '#FFD700',
    shadowOffset: { width: 0, height: 8 },
    shadowOpacity: 0.2,
    shadowRadius: 16,
    elevation: 10,
  },
  premiumTitle: {
    fontSize: 22,
    fontWeight: 'bold',
    color: '#FFD700',
    marginTop: 12,
    marginBottom: 16,
  },
  premiumSubtext: {
    fontSize: 14,
    color: '#888',
  },
  keyContainer: {
    backgroundColor: '#0a0a0a',
    borderRadius: 10,
    padding: 14,
    width: '100%',
    alignItems: 'center',
    marginBottom: 12,
  },
  keyLabel: {
    fontSize: 10,
    color: '#888',
    letterSpacing: 1,
    marginBottom: 6,
  },
  keyValue: {
    fontSize: 17,
    fontWeight: 'bold',
    color: '#4CAF50',
    letterSpacing: 2,
    fontFamily: Platform.OS === 'web' ? 'monospace' : undefined,
  },
  expiryRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    marginBottom: 16,
  },
  expiryText: {
    fontSize: 13,
    color: '#888',
  },
  deactivateButton: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    paddingVertical: 10,
    paddingHorizontal: 16,
    borderRadius: 8,
    borderWidth: 1,
    borderColor: 'rgba(244, 67, 54, 0.3)',
    backgroundColor: 'rgba(244, 67, 54, 0.08)',
  },
  deactivateText: {
    fontSize: 13,
    color: '#f44336',
    fontWeight: '500',
  },
  upgradeCard: {
    backgroundColor: '#1a1a1a',
    borderRadius: 24,
    padding: 24,
    borderWidth: 1,
    borderColor: 'rgba(255, 255, 255, 0.1)',
    marginBottom: 24,
    overflow: 'hidden',
  },
  upgradeRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
    marginBottom: 12,
  },
  upgradeLogo: {
    width: 28,
    height: 28,
  },
  upgradeTitle: {
    fontSize: 22,
    fontWeight: 'bold',
    color: '#fff',
  },
  upgradeDescription: {
    fontSize: 14,
    color: '#888',
    lineHeight: 20,
    marginBottom: 20,
  },
  upgradeButton: {
    backgroundColor: '#4CAF50',
    padding: 16,
    borderRadius: 10,
    alignItems: 'center',
    marginBottom: 12,
  },
  upgradeButtonText: {
    fontSize: 16,
    fontWeight: '600',
    color: '#fff',
  },
  activateKeyLink: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 6,
    paddingVertical: 8,
  },
  activateKeyLinkText: {
    fontSize: 14,
    color: '#4CAF50',
    fontWeight: '500',
  },
  infoCard: {
    backgroundColor: '#1a1a1a',
    borderRadius: 16,
    padding: 20,
    borderWidth: 1,
    borderColor: '#333',
    flexDirection: 'row',
    gap: 16,
    marginBottom: 24,
  },
  infoContent: {
    flex: 1,
  },
  infoTitle: {
    fontSize: 18,
    fontWeight: '600',
    color: '#fff',
    marginBottom: 8,
  },
  infoText: {
    fontSize: 14,
    color: '#888',
    lineHeight: 20,
    marginBottom: 8,
  },
  section: {
    backgroundColor: '#1a1a1a',
    borderRadius: 16,
    padding: 20,
    borderWidth: 1,
    borderColor: '#333',
    marginBottom: 24,
  },
  sectionTitle: {
    fontSize: 18,
    fontWeight: '600',
    color: '#fff',
    marginBottom: 16,
  },
  privacyItem: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    paddingVertical: 12,
    borderBottomWidth: 1,
    borderBottomColor: '#333',
  },
  privacyLabel: {
    fontSize: 16,
    color: '#fff',
  },
  privacyValue: {
    fontSize: 16,
    color: '#4CAF50',
  },
  featureStatus: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
  },
  premiumHint: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    marginTop: 16,
    padding: 12,
    backgroundColor: 'rgba(255, 215, 0, 0.1)',
    borderRadius: 8,
    borderWidth: 1,
    borderColor: 'rgba(255, 215, 0, 0.3)',
  },
  premiumHintText: {
    flex: 1,
    fontSize: 14,
    color: '#FFD700',
  },
  legalItem: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    paddingVertical: 16,
    borderBottomWidth: 1,
    borderBottomColor: '#333',
  },
  legalItemLeft: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
  },
  legalLabel: {
    fontSize: 16,
    color: '#fff',
  },
  version: {
    textAlign: 'center',
    color: '#666',
    fontSize: 14,
    marginTop: 8,
    marginBottom: 32,
  },
});
