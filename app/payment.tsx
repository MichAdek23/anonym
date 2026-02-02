import {
  View,
  Text,
  StyleSheet,
  TouchableOpacity,
  ScrollView,
  Alert,
  ActivityIndicator,
} from 'react-native';
import { useState } from 'react';
import { useRouter } from 'expo-router';
import { SubscriptionService } from '@/lib/subscriptionService';
import { Crown, Check, ArrowLeft } from 'lucide-react-native';

export default function PaymentScreen() {
  const router = useRouter();
  const [processing, setProcessing] = useState(false);

  const handlePayment = async () => {
    Alert.alert(
      'Payment Integration',
      'In production, this would integrate with a payment provider like Razorpay, Stripe, or in-app purchases. For now, would you like to simulate a successful payment?',
      [
        {
          text: 'Cancel',
          style: 'cancel',
        },
        {
          text: 'Simulate Payment',
          onPress: async () => {
            setProcessing(true);
            await new Promise((resolve) => setTimeout(resolve, 2000));

            const paymentRef = `SIM_${Date.now()}`;
            const success = await SubscriptionService.activateSubscription(
              paymentRef
            );

            setProcessing(false);

            if (success) {
              Alert.alert(
                'Success',
                'Your premium subscription has been activated!',
                [
                  {
                    text: 'OK',
                    onPress: () => router.replace('/(tabs)/settings'),
                  },
                ]
              );
            } else {
              Alert.alert('Error', 'Failed to activate subscription');
            }
          },
        },
      ]
    );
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
          <Text style={styles.price}>₹2,000</Text>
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
              <Text style={styles.payButtonText}>Purchase Now - ₹2,000</Text>
            </>
          )}
        </TouchableOpacity>
      </View>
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
});
