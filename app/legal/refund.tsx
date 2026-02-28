import {
  View,
  Text,
  StyleSheet,
  ScrollView,
  TouchableOpacity,
  Platform,
  useWindowDimensions,
  Image,
} from 'react-native';
import { useRouter } from 'expo-router';
import { ArrowLeft } from 'lucide-react-native';
import { useSEO } from '@/lib/useSEO';

export default function RefundPolicyScreen() {
  const router = useRouter();
  const { width } = useWindowDimensions();
  const isWeb = Platform.OS === 'web';
  const isDesktop = width >= 768;

  useSEO({
    title: 'Refund Policy',
    description:
      'Manonym Refund Policy. Understand our refund process and eligibility criteria for premium features on our anonymous messaging platform.',
    path: '/legal/refund',
    ogType: 'article',
    keywords: 'manonym refund policy, anonymous chat refund, messaging app refund',
  });

  return (
    <View style={styles.container}>
      {isWeb ? (
        <View style={styles.navbar}>
          <View style={[styles.navInner, isDesktop && styles.navInnerDesktop]}>
            <TouchableOpacity onPress={() => router.push('/')} style={styles.navLeft}>
              <Image source={require('@/assets/m.png')} style={styles.navLogo} resizeMode="contain" />
              <Text style={styles.navBrand}>Manonym</Text>
            </TouchableOpacity>
            <View style={styles.navRight}>
              <View style={styles.pageBadge}>
                <Text style={styles.pageBadgeText}>Refund Policy</Text>
              </View>
            </View>
          </View>
        </View>
      ) : (
        <View style={styles.header}>
          <TouchableOpacity onPress={() => router.back()} style={styles.backButton}>
            <ArrowLeft size={24} color="#fff" />
          </TouchableOpacity>
          <Text style={styles.headerTitle}>Refund Policy</Text>
        </View>
      )}

      <ScrollView style={styles.scrollView} showsVerticalScrollIndicator={false}>
        <View style={[styles.content, isWeb && isDesktop && styles.contentDesktop]}>
          <Text style={styles.lastUpdated}>Last Updated: February 22, 2026</Text>

          <View style={styles.section}>
            <Text style={styles.sectionTitle}>1. Overview</Text>
            <Text style={styles.paragraph}>
              At Manonym, we strive to provide excellent service and value. This
              Refund Policy explains our approach to refunds for Premium subscription
              purchases.
            </Text>
            <Text style={styles.paragraph}>
              We want you to be satisfied with your purchase. If you're not happy with
              the Premium subscription, we offer a fair and transparent refund process.
            </Text>
          </View>

          <View style={styles.section}>
            <Text style={styles.sectionTitle}>2. Premium Subscription Details</Text>
            <Text style={styles.paragraph}>
              The Manonym Premium subscription is offered as:
            </Text>
            <Text style={styles.bulletPoint}>
              • One-time payment: ₦5,000 (Nigerian Naira)
            </Text>
            <Text style={styles.bulletPoint}>
              • Lifetime ad-free access across all platforms
            </Text>
            <Text style={styles.bulletPoint}>
              • Unlocks screenshot and screen recording capability on iOS and Android
            </Text>
            <Text style={styles.bulletPoint}>
              • No recurring charges
            </Text>
            <Text style={styles.bulletPoint}>
              • Tied to your device session
            </Text>
            <Text style={styles.bulletPoint}>
              • Activated immediately upon successful payment verification
            </Text>
          </View>

          <View style={styles.section}>
            <Text style={styles.sectionTitle}>3. Refund Eligibility</Text>
            <Text style={styles.paragraph}>
              You may be eligible for a refund if:
            </Text>
            <Text style={styles.bulletPoint}>
              • You request a refund within 7 days of purchase
            </Text>
            <Text style={styles.bulletPoint}>
              • The Premium features are not working as described
            </Text>
            <Text style={styles.bulletPoint}>
              • You were charged incorrectly or multiple times
            </Text>
            <Text style={styles.bulletPoint}>
              • Technical issues prevent you from using Premium features
            </Text>
            <Text style={styles.bulletPoint}>
              • You made an accidental purchase
            </Text>
          </View>

          <View style={styles.section}>
            <Text style={styles.sectionTitle}>4. Non-Refundable Situations</Text>
            <Text style={styles.paragraph}>
              Refunds will NOT be granted in the following cases:
            </Text>
            <Text style={styles.bulletPoint}>
              • More than 7 days have passed since purchase
            </Text>
            <Text style={styles.bulletPoint}>
              • You simply changed your mind after using Premium features
            </Text>
            <Text style={styles.bulletPoint}>
              • You uninstalled the app (Premium is device-specific and lost on reinstall)
            </Text>
            <Text style={styles.bulletPoint}>
              • You violated our Terms of Service
            </Text>
            <Text style={styles.bulletPoint}>
              • Your session was terminated for misuse
            </Text>
            <Text style={styles.bulletPoint}>
              • You purchased on a different device and want to transfer Premium status
            </Text>
          </View>

          <View style={styles.section}>
            <Text style={styles.sectionTitle}>5. How to Request a Refund</Text>
            <Text style={styles.paragraph}>
              To request a refund, follow these steps:
            </Text>
            <Text style={styles.bulletPoint}>
              1. Gather your payment transaction details from Paystack
            </Text>
            <Text style={styles.bulletPoint}>
              2. Note the date and amount of the purchase
            </Text>
            <Text style={styles.bulletPoint}>
              3. Explain the reason for your refund request
            </Text>
            <Text style={styles.bulletPoint}>
              4. Include your device information (model and OS version)
            </Text>
            <Text style={styles.paragraph}>
              Due to the anonymous nature of our app, we cannot directly identify you.
              Please include your Paystack transaction reference to help us locate your
              payment.
            </Text>
          </View>

          <View style={styles.section}>
            <Text style={styles.sectionTitle}>6. Refund Processing Time</Text>
            <Text style={styles.paragraph}>
              Once your refund request is approved:
            </Text>
            <Text style={styles.bulletPoint}>
              • We will process the refund within 3-5 business days
            </Text>
            <Text style={styles.bulletPoint}>
              • Paystack will handle the actual refund transaction
            </Text>
            <Text style={styles.bulletPoint}>
              • The refund will be credited to your original payment method
            </Text>
            <Text style={styles.bulletPoint}>
              • Bank processing may take an additional 5-10 business days
            </Text>
            <Text style={styles.paragraph}>
              Please note that we cannot expedite the bank processing time as it is
              outside our control.
            </Text>
          </View>

          <View style={styles.section}>
            <Text style={styles.sectionTitle}>7. Partial Refunds</Text>
            <Text style={styles.paragraph}>
              We do not offer partial refunds. Since the Premium subscription is a
              one-time lifetime purchase, refunds (if approved) will be for the full
              amount of ₦5,000.
            </Text>
          </View>

          <View style={styles.section}>
            <Text style={styles.sectionTitle}>8. Technical Issues</Text>
            <Text style={styles.paragraph}>
              If you experience technical issues with Premium features:
            </Text>
            <Text style={styles.bulletPoint}>
              • Verify that the payment was successfully processed
            </Text>
            <Text style={styles.bulletPoint}>
              • Restart the app to ensure Premium status is recognized
            </Text>
            <Text style={styles.bulletPoint}>
              • Check that you have an internet connection
            </Text>
            <Text style={styles.bulletPoint}>
              • Try clearing the app cache and restarting
            </Text>
            <Text style={styles.paragraph}>
              If issues persist after troubleshooting, you may be eligible for a refund
              within the 7-day window.
            </Text>
          </View>

          <View style={styles.section}>
            <Text style={styles.sectionTitle}>9. Accidental Purchases</Text>
            <Text style={styles.paragraph}>
              If you made an accidental purchase:
            </Text>
            <Text style={styles.bulletPoint}>
              • Request a refund immediately (within 24 hours for fastest processing)
            </Text>
            <Text style={styles.bulletPoint}>
              • Provide transaction details to verify the purchase
            </Text>
            <Text style={styles.bulletPoint}>
              • Explain how the purchase was accidental
            </Text>
            <Text style={styles.paragraph}>
              We are generally accommodating with genuine accidental purchases reported
              promptly.
            </Text>
          </View>

          <View style={styles.section}>
            <Text style={styles.sectionTitle}>10. Payment Provider Policies</Text>
            <Text style={styles.paragraph}>
              All payments are processed through Paystack. Their policies also apply:
            </Text>
            <Text style={styles.bulletPoint}>
              • Paystack may have its own dispute resolution process
            </Text>
            <Text style={styles.bulletPoint}>
              • Bank chargebacks are handled separately
            </Text>
            <Text style={styles.bulletPoint}>
              • Payment provider fees may not be refundable
            </Text>
            <Text style={styles.paragraph}>
              Please review Paystack's terms and policies for complete information about
              payment processing.
            </Text>
          </View>

          <View style={styles.section}>
            <Text style={styles.sectionTitle}>11. Fraudulent Purchases</Text>
            <Text style={styles.paragraph}>
              If you notice unauthorized or fraudulent charges:
            </Text>
            <Text style={styles.bulletPoint}>
              • Contact Paystack immediately to report fraud
            </Text>
            <Text style={styles.bulletPoint}>
              • Contact your bank to dispute the charge
            </Text>
            <Text style={styles.bulletPoint}>
              • Provide us with transaction details for investigation
            </Text>
            <Text style={styles.paragraph}>
              Fraudulent charges will be fully refunded once verified. We take payment
              security seriously and will cooperate with investigations.
            </Text>
          </View>

          <View style={styles.section}>
            <Text style={styles.sectionTitle}>12. Multiple Device Purchases</Text>
            <Text style={styles.paragraph}>
              Premium subscriptions are device-specific and non-transferable:
            </Text>
            <Text style={styles.bulletPoint}>
              • Purchasing on multiple devices requires separate payments
            </Text>
            <Text style={styles.bulletPoint}>
              • We cannot transfer Premium status between devices
            </Text>
            <Text style={styles.bulletPoint}>
              • Refunds for duplicate purchases may be considered case-by-case
            </Text>
            <Text style={styles.paragraph}>
              If you accidentally purchased Premium on the wrong device, contact us
              immediately for possible resolution.
            </Text>
          </View>

          <View style={styles.section}>
            <Text style={styles.sectionTitle}>13. App Uninstallation and Data Clearing</Text>
            <Text style={styles.paragraph}>
              Important: Uninstalling the app or clearing app data removes your Premium
              status permanently.
            </Text>
            <Text style={styles.bulletPoint}>
              • Premium is tied to your anonymous session ID stored on your device
            </Text>
            <Text style={styles.bulletPoint}>
              • Reinstalling the app generates a new session with no Premium status
            </Text>
            <Text style={styles.bulletPoint}>
              • Clearing app data in device settings has the same effect as uninstalling
            </Text>
            <Text style={styles.bulletPoint}>
              • We cannot restore Premium after uninstallation or data clearing
            </Text>
            <Text style={styles.bulletPoint}>
              • No refunds are given for loss of Premium status due to uninstallation or data clearing
            </Text>
            <Text style={styles.paragraph}>
              Think carefully before uninstalling or clearing app data if you have an
              active Premium subscription.
            </Text>
          </View>

          <View style={styles.section}>
            <Text style={styles.sectionTitle}>14. Future Changes</Text>
            <Text style={styles.paragraph}>
              This Refund Policy may be updated from time to time. Changes will be
              posted in the app. Purchases made before policy changes are subject to
              the policy in effect at the time of purchase.
            </Text>
          </View>

          <View style={styles.section}>
            <Text style={styles.sectionTitle}>15. Contact for Refunds</Text>
            <Text style={styles.paragraph}>
              Due to the anonymous nature of our service, we cannot provide direct
              customer support. However, you can initiate a refund through:
            </Text>
            <Text style={styles.bulletPoint}>
              • Paystack's payment dispute process
            </Text>
            <Text style={styles.bulletPoint}>
              • Your bank's chargeback system (for legitimate issues)
            </Text>
            <Text style={styles.paragraph}>
              We will honor legitimate refund requests processed through these channels
              within the 7-day window.
            </Text>
          </View>

          <View style={styles.section}>
            <Text style={styles.sectionTitle}>16. Fair Use</Text>
            <Text style={styles.paragraph}>
              We trust our users to act in good faith. However:
            </Text>
            <Text style={styles.bulletPoint}>
              • Repeated refund requests may be declined
            </Text>
            <Text style={styles.bulletPoint}>
              • Abusing the refund policy may result in being blocked
            </Text>
            <Text style={styles.bulletPoint}>
              • Fraudulent refund claims will be reported
            </Text>
            <Text style={styles.paragraph}>
              Our refund policy is designed to be fair to both users and us. We
              appreciate honest and reasonable use of this policy.
            </Text>
          </View>

          <View style={styles.footer}>
            <Text style={styles.footerText}>
              By purchasing the Premium subscription, you acknowledge that you have
              read and understood this Refund Policy.
            </Text>
          </View>
        </View>
      </ScrollView>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: '#0a0a0a',
  },
  navbar: {
    borderBottomWidth: 1,
    borderBottomColor: 'rgba(255, 255, 255, 0.06)',
    paddingHorizontal: 24,
  },
  navInner: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    paddingVertical: 16,
    width: '100%',
  },
  navInnerDesktop: {
    maxWidth: 1200,
    alignSelf: 'center',
  },
  navLeft: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
  },
  navRight: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  navLogo: {
    width: 32,
    height: 32,
  },
  navBrand: {
    fontSize: 18,
    fontWeight: '700',
    color: '#fff',
    letterSpacing: 0.3,
  },
  pageBadge: {
    backgroundColor: 'rgba(76, 175, 80, 0.12)',
    borderWidth: 1,
    borderColor: 'rgba(76, 175, 80, 0.25)',
    paddingHorizontal: 16,
    paddingVertical: 8,
    borderRadius: 50,
  },
  pageBadgeText: {
    fontSize: 13,
    fontWeight: '600',
    color: '#4CAF50',
  },
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: 20,
    paddingTop: 60,
    paddingBottom: 20,
    backgroundColor: '#1a1a1a',
    borderBottomWidth: 1,
    borderBottomColor: '#333',
  },
  backButton: {
    marginRight: 16,
  },
  headerTitle: {
    fontSize: 20,
    fontWeight: '600',
    color: '#fff',
  },
  scrollView: {
    flex: 1,
  },
  content: {
    padding: 20,
  },
  contentDesktop: {
    maxWidth: 900,
    alignSelf: 'center',
    width: '100%',
    paddingHorizontal: 40,
    paddingVertical: 40,
  },
  lastUpdated: {
    fontSize: 14,
    color: '#888',
    marginBottom: 24,
    fontStyle: 'italic',
  },
  section: {
    marginBottom: 24,
  },
  sectionTitle: {
    fontSize: 18,
    fontWeight: '600',
    color: '#4CAF50',
    marginBottom: 12,
  },
  paragraph: {
    fontSize: 15,
    color: '#ccc',
    lineHeight: 22,
    marginBottom: 12,
  },
  bulletPoint: {
    fontSize: 15,
    color: '#ccc',
    lineHeight: 22,
    marginBottom: 8,
    paddingLeft: 16,
  },
  footer: {
    marginTop: 24,
    paddingTop: 24,
    borderTopWidth: 1,
    borderTopColor: '#333',
  },
  footerText: {
    fontSize: 14,
    color: '#888',
    textAlign: 'center',
    fontStyle: 'italic',
  },
});
