import {
  View,
  Text,
  StyleSheet,
  TouchableOpacity,
  ScrollView,
  Alert as NativeAlert,
  ActivityIndicator,
  Modal,
  TextInput,
  Platform,
  Image,
} from 'react-native';
import { useState, useEffect } from 'react';
import { Toast } from '@/lib/toast';
import { useRouter } from 'expo-router';
import { WebView } from 'react-native-webview';
import { useScreenshotProtection } from '@/hooks/useScreenshotProtection';
import { SubscriptionService } from '@/lib/subscriptionService';
import { PaystackService } from '@/lib/paystackService';
import { ProductKeyService } from '@/lib/productKeyService';
import { Check, ArrowLeft, X, Key, RefreshCw, Calendar } from 'lucide-react-native';

export default function PaymentScreen() {
  const router = useRouter();
  const [processing, setProcessing] = useState(false);
  const [showEmailModal, setShowEmailModal] = useState(false);
  const [email, setEmail] = useState('');
  const [showWebView, setShowWebView] = useState(false);
  const [paymentUrl, setPaymentUrl] = useState('');
  const [paymentReference, setPaymentReference] = useState('');
  const [showProductKey, setShowProductKey] = useState('');
  const [showSuccessModal, setShowSuccessModal] = useState(false);
  const [localPrice, setLocalPrice] = useState({
    formatted: '\u20A65,000',
    currency: 'NGN',
    isLocal: true,
  });

  useScreenshotProtection();

  useEffect(() => {
    (async () => {
      try {
        const res = await fetch(
          `${process.env.EXPO_PUBLIC_SUPABASE_URL}/functions/v1/get-local-price`
        );
        if (res.ok) {
          const data = await res.json();
          if (data.formatted) setLocalPrice(data);
        }
      } catch {}
    })();
  }, []);

  const handlePayment = () => {
    setShowEmailModal(true);
  };

  const startPayment = async () => {
    if (!email.trim()) {
      Toast.show('Email Required', 'Please enter your email address');
      return;
    }

    const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
    if (!emailRegex.test(email)) {
      Toast.show('Invalid Email', 'Please enter a valid email address');
      return;
    }

    setShowEmailModal(false);
    setProcessing(true);

    const reference = await SubscriptionService.initializePayment(email);

    if (!reference) {
      setProcessing(false);
      Toast.show('Error', 'Failed to initialize payment. Please try again.');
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

      const success = await SubscriptionService.verifyPaymentStatus(
        paymentReference,
        5
      );

      if (success) {
        const activation = await ProductKeyService.getCachedActivation();
        if (activation?.productKey) {
          const formatted = formatProductKey(activation.productKey);
          setShowProductKey(formatted);
          setShowSuccessModal(true);
        } else {
          Toast.show(
            'Payment Successful!',
            'Your premium access has been activated. Check your email for your product key.'
          );
          router.replace('/(tabs)/settings');
        }
      } else {
        Toast.show(
          'Verification Pending',
          'Your payment is being verified. Please check back in a few moments.'
        );
        router.replace('/(tabs)/settings');
      }

      setProcessing(false);
    }
  };

  const formatProductKey = (key: string): string => {
    const clean = key.replace(/-/g, '');
    if (clean.length !== 16) return key;
    return `${clean.slice(0, 4)}-${clean.slice(4, 8)}-${clean.slice(8, 12)}-${clean.slice(12, 16)}`;
  };

  const handleSuccessClose = () => {
    setShowSuccessModal(false);
    router.replace('/(tabs)/settings');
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
          <Image source={require('@/assets/m.png')} style={styles.heroLogo} resizeMode="contain" />
          <Text style={styles.heroTitle}>Go Ad-Free</Text>
          <Text style={styles.heroSubtitle}>
            Annual premium access with a transferable product key.
          </Text>
          <Text style={styles.price}>{localPrice.formatted}</Text>
          <Text style={styles.priceSubtext}>
            per year{!localPrice.isLocal ? ' (\u2248 \u20A65,000)' : ''}
          </Text>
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
              <Key size={20} color="#fff" />
            </View>
            <View style={styles.featureContent}>
              <Text style={styles.featureTitle}>Product Key System</Text>
              <Text style={styles.featureDescription}>
                Get a unique product key sent to your email. Use it on any device - never lose your purchase.
              </Text>
            </View>
          </View>

          <View style={styles.feature}>
            <View style={styles.checkmark}>
              <RefreshCw size={20} color="#fff" />
            </View>
            <View style={styles.featureContent}>
              <Text style={styles.featureTitle}>Transfer Between Devices</Text>
              <Text style={styles.featureDescription}>
                Deactivate on one device and activate on another anytime.
              </Text>
            </View>
          </View>

          <View style={styles.feature}>
            <View style={styles.checkmark}>
              <Calendar size={20} color="#fff" />
            </View>
            <View style={styles.featureContent}>
              <Text style={styles.featureTitle}>1 Year of Premium</Text>
              <Text style={styles.featureDescription}>
                Your key is valid for a full year from the date of purchase.
              </Text>
            </View>
          </View>
        </View>

        <View style={styles.securitySection}>
          <Text style={styles.securityTitle}>Secure Payment</Text>
          <Text style={styles.securityText}>
            Your payment is processed securely. We do not store your payment
            information. Your product key will be sent to your email and
            automatically activated on this device.
          </Text>
        </View>

        <TouchableOpacity
          style={styles.activateKeyButton}
          onPress={() => router.push('/activate-key')}>
          <Key size={20} color="#4CAF50" />
          <Text style={styles.activateKeyText}>Already have a product key?</Text>
        </TouchableOpacity>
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
              <Image source={require('@/assets/m.png')} style={styles.buttonLogo} resizeMode="contain" />
              <Text style={styles.payButtonText}>Purchase Now - {localPrice.formatted}/yr</Text>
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
              Your product key will be sent to this email. You'll also receive your payment receipt.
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
        visible={showSuccessModal}
        transparent
        animationType="fade"
        onRequestClose={handleSuccessClose}>
        <View style={styles.modalOverlay}>
          <View style={styles.successModal}>
            <View style={styles.successIcon}>
              <Key size={40} color="#4CAF50" />
            </View>
            <Text style={styles.successTitle}>Premium Activated!</Text>
            <Text style={styles.successDescription}>
              Your product key has been automatically activated on this device.
              Save it somewhere safe for future use.
            </Text>
            <View style={styles.keyDisplay}>
              <Text style={styles.keyLabel}>YOUR PRODUCT KEY</Text>
              <Text style={styles.keyValue} selectable>{showProductKey}</Text>
            </View>
            <Text style={styles.keyHint}>
              This key is valid for 1 year. You can find it in Settings or check your email.
            </Text>
            <TouchableOpacity
              style={styles.modalButton}
              onPress={handleSuccessClose}>
              <Text style={styles.modalButtonText}>Got it</Text>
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
                if (Platform.OS === 'web') {
                  if (window.confirm('Are you sure you want to cancel this payment?')) {
                    setShowWebView(false);
                  }
                } else {
                  NativeAlert.alert(
                    'Cancel Payment?',
                    'Are you sure you want to cancel this payment?',
                    [
                      { text: 'No', style: 'cancel' },
                      { text: 'Yes', onPress: () => setShowWebView(false), style: 'destructive' },
                    ]
                  );
                }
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
  heroLogo: {
    width: 64,
    height: 64,
  },
  buttonLogo: {
    width: 24,
    height: 24,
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
  priceSubtext: {
    fontSize: 16,
    color: '#888',
    marginTop: 4,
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
  activateKeyButton: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 8,
    padding: 16,
    marginHorizontal: 20,
    marginVertical: 24,
    borderWidth: 1,
    borderColor: '#333',
    borderRadius: 12,
    backgroundColor: '#1a1a1a',
  },
  activateKeyText: {
    fontSize: 16,
    color: '#4CAF50',
    fontWeight: '500',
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
  successModal: {
    backgroundColor: '#1a1a1a',
    borderRadius: 16,
    padding: 28,
    width: '100%',
    maxWidth: 400,
    borderWidth: 1,
    borderColor: '#4CAF50',
    alignItems: 'center',
  },
  successIcon: {
    width: 80,
    height: 80,
    borderRadius: 40,
    backgroundColor: 'rgba(76, 175, 80, 0.15)',
    justifyContent: 'center',
    alignItems: 'center',
    marginBottom: 20,
  },
  successTitle: {
    fontSize: 24,
    fontWeight: 'bold',
    color: '#fff',
    marginBottom: 12,
  },
  successDescription: {
    fontSize: 14,
    color: '#888',
    textAlign: 'center',
    lineHeight: 20,
    marginBottom: 20,
  },
  keyDisplay: {
    backgroundColor: '#0a0a0a',
    borderWidth: 2,
    borderColor: '#4CAF50',
    borderRadius: 12,
    padding: 16,
    width: '100%',
    alignItems: 'center',
    marginBottom: 16,
  },
  keyLabel: {
    fontSize: 11,
    color: '#888',
    letterSpacing: 1,
    marginBottom: 8,
  },
  keyValue: {
    fontSize: 20,
    fontWeight: 'bold',
    color: '#4CAF50',
    letterSpacing: 2,
    fontFamily: Platform.OS === 'web' ? 'monospace' : undefined,
  },
  keyHint: {
    fontSize: 13,
    color: '#666',
    textAlign: 'center',
    lineHeight: 18,
    marginBottom: 20,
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
