import {
  View,
  Text,
  StyleSheet,
  TouchableOpacity,
  ScrollView,
  Alert,
} from 'react-native';
import { useState, useEffect } from 'react';
import { SubscriptionService } from '@/lib/subscriptionService';
import { Crown, Shield, Zap, Info, FileText, Lock, Scale } from 'lucide-react-native';
import { useRouter } from 'expo-router';

export default function SettingsScreen() {
  const [hasSubscription, setHasSubscription] = useState(false);
  const [loading, setLoading] = useState(true);
  const router = useRouter();

  useEffect(() => {
    checkSubscription();
  }, []);

  const checkSubscription = async () => {
    const status = await SubscriptionService.hasActiveSubscription();
    setHasSubscription(status);
    setLoading(false);
  };

  const handleUpgrade = () => {
    router.push('/payment');
  };

  return (
    <ScrollView style={styles.container} showsVerticalScrollIndicator={false}>
      <View style={styles.content}>
        <View style={styles.header}>
          <Text style={styles.title}>Settings</Text>
        </View>

        {hasSubscription ? (
          <View style={styles.premiumCard}>
            <Crown size={48} color="#FFD700" />
            <Text style={styles.premiumTitle}>Premium Active</Text>
            <Text style={styles.premiumSubtitle}>
              You have lifetime ad-free access
            </Text>
          </View>
        ) : (
          <View style={styles.upgradeCard}>
            <View style={styles.upgradeHeader}>
              <Crown size={32} color="#FFD700" />
              <Text style={styles.upgradeTitle}>Go Premium</Text>
            </View>
            <Text style={styles.upgradePrice}>₦5,000</Text>
            <Text style={styles.upgradePriceSubtext}>One-time payment • Lifetime access</Text>

            <View style={styles.features}>
              <View style={styles.feature}>
                <Zap size={20} color="#4CAF50" />
                <Text style={styles.featureText}>No ads, ever</Text>
              </View>
              <View style={styles.feature}>
                <Shield size={20} color="#4CAF50" />
                <Text style={styles.featureText}>Lifetime access</Text>
              </View>
              <View style={styles.feature}>
                <Crown size={20} color="#4CAF50" />
                <Text style={styles.featureText}>Support development</Text>
              </View>
            </View>

            <TouchableOpacity
              style={styles.upgradeButton}
              onPress={handleUpgrade}>
              <Text style={styles.upgradeButtonText}>Upgrade Now</Text>
            </TouchableOpacity>
          </View>
        )}

        <View style={styles.infoCard}>
          <Info size={24} color="#4CAF50" />
          <View style={styles.infoContent}>
            <Text style={styles.infoTitle}>About Anonymous Chat</Text>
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
            <Text style={styles.infoText}>
              For free users, minimal ads appear every 10 minutes or after 200 messages
              to help sustain the app. Upgrade to Premium for a completely ad-free experience.
            </Text>
          </View>
        </View>

        <View style={styles.section}>
          <Text style={styles.sectionTitle}>Privacy Features</Text>
          <View style={styles.privacyItem}>
            <Text style={styles.privacyLabel}>Screenshot Protection</Text>
            <Text style={styles.privacyValue}>Enabled</Text>
          </View>
          <View style={styles.privacyItem}>
            <Text style={styles.privacyLabel}>Screen Recording Block</Text>
            <Text style={styles.privacyValue}>Enabled</Text>
          </View>
          <View style={styles.privacyItem}>
            <Text style={styles.privacyLabel}>Anonymous Sessions</Text>
            <Text style={styles.privacyValue}>Active</Text>
          </View>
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
    paddingTop: 40,
  },
  title: {
    fontSize: 32,
    fontWeight: 'bold',
    color: '#fff',
  },
  premiumCard: {
    backgroundColor: '#1a1a1a',
    borderRadius: 16,
    padding: 32,
    alignItems: 'center',
    borderWidth: 2,
    borderColor: '#FFD700',
    marginBottom: 24,
  },
  premiumTitle: {
    fontSize: 24,
    fontWeight: 'bold',
    color: '#FFD700',
    marginTop: 16,
  },
  premiumSubtitle: {
    fontSize: 16,
    color: '#888',
    marginTop: 8,
  },
  upgradeCard: {
    backgroundColor: '#1a1a1a',
    borderRadius: 16,
    padding: 24,
    borderWidth: 1,
    borderColor: '#333',
    marginBottom: 24,
  },
  upgradeHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
    marginBottom: 16,
  },
  upgradeTitle: {
    fontSize: 24,
    fontWeight: 'bold',
    color: '#fff',
  },
  upgradePrice: {
    fontSize: 40,
    fontWeight: 'bold',
    color: '#4CAF50',
  },
  upgradePriceSubtext: {
    fontSize: 16,
    color: '#888',
    marginBottom: 24,
  },
  features: {
    gap: 12,
    marginBottom: 24,
  },
  feature: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
  },
  featureText: {
    fontSize: 16,
    color: '#fff',
  },
  upgradeButton: {
    backgroundColor: '#4CAF50',
    padding: 16,
    borderRadius: 8,
    alignItems: 'center',
  },
  upgradeButtonText: {
    fontSize: 18,
    fontWeight: '600',
    color: '#fff',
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
