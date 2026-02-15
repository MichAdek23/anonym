import {
  View,
  Text,
  StyleSheet,
  TouchableOpacity,
  ScrollView,
  Alert,
  ActivityIndicator,
  Modal,
  TextInput,
  Platform,
} from 'react-native';
import { useState, useEffect } from 'react';
import { useRouter } from 'expo-router';
import { WebView } from 'react-native-webview';
import * as ScreenCapture from 'expo-screen-capture';
import { SubscriptionService } from '@/lib/subscriptionService';
import { PaystackService } from '@/lib/paystackService';
import { Crown, Check, ArrowLeft, X } from 'lucide-react-native';

export default function PaymentScreen() {
  const router = useRouter();
  const [processing, setProcessing] = useState(false);
  const [showEmailModal, setShowEmailModal] = useState(false);
  const [email, setEmail] = useState('');
  const [showWebView, setShowWebView] = useState(false);
  const [paymentUrl, setPaymentUrl] = useState('');
  const [paymentReference, setPaymentReference] = useState('');

  useEffect(() => {
    const manageScreenshotProtection = async () => {
      if (Platform.OS !== 'web') {
        try {
          const hasPremium = await SubscriptionService.hasActiveSubscription();

          if (hasPremium) {
            await ScreenCapture.allowScreenCaptureAsync();
          } else {
            await ScreenCapture.preventScreenCaptureAsync();
          }
        } catch (error) {
          console.log('Screenshot protection not available on this device');
        }
      }
    };

    manageScreenshotProtection();

    return () => {
      if (Platform.OS !== 'web') {
        ScreenCapture.allowScreenCaptureAsync().catch(() => {});
      }
    };
  }, []);

  const handlePayment = () => {
    setShowEmailModal(true);
  };

  const startPayment = async () => {
    if (!email.trim()) {
      Alert.alert('Email Required', 'Please enter your email address');
      return;
    }

    const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
    if (!emailRegex.test(email)) {
      Alert.alert('Invalid Email', 'Please enter a valid email address');
      return;
    }

    setShowEmailModal(false);
    setProcessing(true);

    const reference = await SubscriptionService.initializePayment(email);

    if (!reference) {
      setProcessing(false);
      Alert.alert('Error', 'Failed to initialize payment. Please try again.');
      return;
    }

    const publicKey = process.env.EXPO_PUBLIC_PAYSTACK_PUBLIC_KEY!;
    const callbackUrl = `${process.env.EXPO_PUBLIC_SUPABASE_URL}/functions/v1/verify-payment`;

    const paystackUrl = PaystackService.getPaymentUrl({
      publicKey,
      amount: 500000,
      email: email.trim(),
      reference,
      callbackUrl,
    });

    setPaymentReference(reference);
    setPaymentUrl(paystackUrl);
    setProcessing(false);
    setShowWebView(true);
  };

  const handleWebViewNavigationStateChange = async (navState: any) => {
    const { url } = navState;

    if (url.includes('verify-payment') && url.includes('reference=')) {
      setShowWebView(false);
      setProcessing(true);

      await new Promise((resolve) => setTimeout(resolve, 3000));

      const success = await SubscriptionService.activateSubscription(paymentReference);

      setProcessing(false);

      if (success) {
        Alert.alert(
          'Payment Successful!',
          'Your Premium subscription has been activated. Enjoy ad-free messaging!',
          [
            {
              text: 'OK',
              onPress: () => router.replace('/(tabs)/settings'),
            },
          ]
        );
      } else {
        Alert.alert(
          'Verification Pending',
          'Your payment is being verified. Premium features will be activated shortly.',
          [
            {
              text: 'OK',
              onPress: () => router.replace('/(tabs)/settings'),
            },
          ]
        );
      }
    }
  };

  return (
    <View style={styles.container}>
      <View style={styles.header}>
        <TouchableOpacity
          onPress={() => router.back()}
          style={styles.backButton}>
          <ArrowLeft size={24} color="#fff" />
        </TouchableOpacity>
        <Text style={styles.headerTitle}>Upgrade to Premium</Text>
        <View style={{ width: 24 }} />
      </View>

      <ScrollView style={styles.content}>
        <View style={styles.heroSection}>
          <Crown size={64} color="#FFD700" />
          <Text style={styles.heroTitle}>Go Ad-Free Forever</Text>
          <Text style={styles.heroSubtitle}>
            One-time payment. Lifetime access.
          </Text>
          <Text style={styles.price}>₦5,000</Text>
        </View>

        <View style={styles.featuresSection}>
          <Text style={styles.sectionTitle}>What You Get</Text>

          <View style={styles.feature}>
            <View style={styles.checkmark}>
              <Check size={20} color="#fff" />
            </View>
            <View style={styles.featureContent}>
              <Text style={styles.featureTitle}>No Ads, Ever</Text>
              <Text style={styles.featureDescription}>
                Chat without interruptions. No ads will be shown.
              </Text>
            </View>
          </View>

          <View style={styles.feature}>
            <View style={styles.checkmark}>
              <Check size={20} color="#fff" />
            </View>
            <View style={styles.featureContent}>
              <Text style={styles.featureTitle}>Screenshot & Screen Recording</Text>
              <Text style={styles.featureDescription}>
                Unlock the ability to take screenshots and record your screen.
              </Text>
            </View>
          </View>

          <View style={styles.feature}>
            <View style={styles.checkmark}>
              <Check size={20} color="#fff" />
            </View>
            <View style={styles.featureContent}>
              <Text style={styles.featureTitle}>Lifetime Access</Text>
              <Text style={styles.featureDescription}>
                Pay once, enjoy forever. No recurring charges.
              </Text>
            </View>
          </View>

          <View style={styles.feature}>
            <View style={styles.checkmark}>
              <Check size={20} color="#fff" />
            </View>
            <View style={styles.featureContent}>
              <Text style={styles.featureTitle}>Support Development</Text>
              <Text style={styles.featureDescription}>
                Help us maintain and improve the app for everyone.
              </Text>
            </View>
          </View>

          <View style={styles.feature}>
            <View style={styles.checkmark}>
              <Check size={20} color="#fff" />
            </View>
            <View style={styles.featureContent}>
              <Text style={styles.featureTitle}>Instant Activation</Text>
              <Text style={styles.featureDescription}>
                Premium features activate immediately after payment.
              </Text>
            </View>
          </View>
        </View>

        <View style={styles.securitySection}>
          <Text style={styles.securityTitle}>Secure Payment</Text>
          <Text style={styles.securityText}>
            Your payment is processed securely. We do not store your payment
            information.
          </Text>
        </View>
      </ScrollView>

      <View style={styles.footer}>
        <TouchableOpacity
          style={[
            styles.payButton,
            processing && styles.payButtonDisabled,
          ]}
          onPress={handlePayment}
          disabled={processing}>
          {processing ? (
            <ActivityIndicator color="#fff" />
          ) : (
            <>
              <Crown size={24} color="#fff" />
              <Text style={styles.payButtonText}>Purchase Now - ₦5,000</Text>
            </>
          )}
        </TouchableOpacity>
      </View>

      <Modal
        visible={showEmailModal}
        transparent
        animationType="fade"
        onRequestClose={() => setShowEmailModal(false)}>
        <View style={styles.modalOverlay}>
          <View style={styles.emailModal}>
            <View style={styles.modalHeader}>
              <Text style={styles.modalTitle}>Enter Email</Text>
              <TouchableOpacity onPress={() => setShowEmailModal(false)}>
                <X size={24} color="#fff" />
              </TouchableOpacity>
            </View>
            <Text style={styles.modalDescription}>
              We'll send your payment receipt to this email
            </Text>
            <TextInput
              style={styles.emailInput}
              placeholder="your@email.com"
              placeholderTextColor="#666"
              value={email}
              onChangeText={setEmail}
              keyboardType="email-address"
              autoCapitalize="none"
              autoCorrect={false}
            />
            <TouchableOpacity
              style={styles.modalButton}
              onPress={startPayment}>
              <Text style={styles.modalButtonText}>Continue to Payment</Text>
            </TouchableOpacity>
          </View>
        </View>
      </Modal>

      <Modal
        visible={showWebView}
        animationType="slide"
        onRequestClose={() => setShowWebView(false)}>
        <View style={styles.webViewContainer}>
          <View style={styles.webViewHeader}>
            <Text style={styles.webViewTitle}>Complete Payment</Text>
            <TouchableOpacity
              onPress={() => {
                Alert.alert(
                  'Cancel Payment?',
                  'Are you sure you want to cancel this payment?',
                  [
                    { text: 'No', style: 'cancel' },
                    {
                      text: 'Yes',
                      onPress: () => setShowWebView(false),
                      style: 'destructive',
                    },
                  ]
                );
              }}>
              <X size={24} color="#fff" />
            </TouchableOpacity>
          </View>
          <WebView
            source={{ uri: paymentUrl }}
            onNavigationStateChange={handleWebViewNavigationStateChange}
            startInLoadingState
            renderLoading={() => (
              <View style={styles.webViewLoading}>
                <ActivityIndicator size="large" color="#4CAF50" />
              </View>
            )}
          />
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
  heroSection: {
    alignItems: 'center',
    padding: 40,
    backgroundColor: '#1a1a1a',
    marginBottom: 24,
  },
  heroTitle: {
    fontSize: 28,
    fontWeight: 'bold',
    color: '#fff',
    marginTop: 16,
    textAlign: 'center',
  },
  heroSubtitle: {
    fontSize: 16,
    color: '#888',
    marginTop: 8,
    textAlign: 'center',
  },
  price: {
    fontSize: 48,
    fontWeight: 'bold',
    color: '#4CAF50',
    marginTop: 16,
  },
  featuresSection: {
    padding: 20,
  },
  sectionTitle: {
    fontSize: 22,
    fontWeight: 'bold',
    color: '#fff',
    marginBottom: 20,
  },
  feature: {
    flexDirection: 'row',
    marginBottom: 24,
    gap: 16,
  },
  checkmark: {
    width: 32,
    height: 32,
    borderRadius: 16,
    backgroundColor: '#4CAF50',
    justifyContent: 'center',
    alignItems: 'center',
  },
  featureContent: {
    flex: 1,
  },
  featureTitle: {
    fontSize: 18,
    fontWeight: '600',
    color: '#fff',
    marginBottom: 4,
  },
  featureDescription: {
    fontSize: 14,
    color: '#888',
    lineHeight: 20,
  },
  securitySection: {
    padding: 20,
    backgroundColor: '#1a1a1a',
    marginTop: 24,
    marginBottom: 24,
  },
  securityTitle: {
    fontSize: 16,
    fontWeight: '600',
    color: '#4CAF50',
    marginBottom: 8,
  },
  securityText: {
    fontSize: 14,
    color: '#888',
    lineHeight: 20,
  },
  footer: {
    padding: 20,
    backgroundColor: '#1a1a1a',
    borderTopWidth: 1,
    borderTopColor: '#333',
  },
  payButton: {
    flexDirection: 'row',
    backgroundColor: '#4CAF50',
    padding: 18,
    borderRadius: 12,
    alignItems: 'center',
    justifyContent: 'center',
    gap: 12,
  },
  payButtonDisabled: {
    opacity: 0.6,
  },
  payButtonText: {
    fontSize: 18,
    fontWeight: 'bold',
    color: '#fff',
  },
  modalOverlay: {
    flex: 1,
    backgroundColor: 'rgba(0, 0, 0, 0.8)',
    justifyContent: 'center',
    alignItems: 'center',
    padding: 20,
  },
  emailModal: {
    backgroundColor: '#1a1a1a',
    borderRadius: 16,
    padding: 24,
    width: '100%',
    maxWidth: 400,
    borderWidth: 1,
    borderColor: '#333',
  },
  modalHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 16,
  },
  modalTitle: {
    fontSize: 22,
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
  webViewContainer: {
    flex: 1,
    backgroundColor: '#0a0a0a',
  },
  webViewHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    padding: 16,
    backgroundColor: '#1a1a1a',
    borderBottomWidth: 1,
    borderBottomColor: '#333',
    paddingTop: 50,
  },
  webViewTitle: {
    fontSize: 18,
    fontWeight: '600',
    color: '#fff',
  },
  webViewLoading: {
    position: 'absolute',
    top: 0,
    left: 0,
    right: 0,
    bottom: 0,
    justifyContent: 'center',
    alignItems: 'center',
    backgroundColor: '#0a0a0a',
  },
});
