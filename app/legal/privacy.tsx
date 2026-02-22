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

export default function PrivacyPolicyScreen() {
  const router = useRouter();
  const { width } = useWindowDimensions();
  const isWeb = Platform.OS === 'web';
  const isDesktop = width >= 768;

  useSEO({
    title: 'Privacy Policy',
    description:
      'Manonym Privacy Policy. Learn how we protect your anonymity and handle data in our anonymous messaging platform. No personal data collected, no tracking, complete privacy.',
    path: '/legal/privacy',
    ogType: 'article',
    keywords: 'manonym privacy policy, anonymous messaging privacy, data protection, no tracking policy',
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
                <Text style={styles.pageBadgeText}>Privacy Policy</Text>
              </View>
            </View>
          </View>
        </View>
      ) : (
        <View style={styles.header}>
          <TouchableOpacity onPress={() => router.back()} style={styles.backButton}>
            <ArrowLeft size={24} color="#fff" />
          </TouchableOpacity>
          <Text style={styles.headerTitle}>Privacy Policy</Text>
        </View>
      )}

      <ScrollView style={styles.scrollView} showsVerticalScrollIndicator={false}>
        <View style={[styles.content, isWeb && isDesktop && styles.contentDesktop]}>
          <Text style={styles.lastUpdated}>Last Updated: February 3, 2026</Text>

          <View style={styles.section}>
            <Text style={styles.sectionTitle}>1. Introduction</Text>
            <Text style={styles.paragraph}>
              Welcome to Anonymous Chat. We are committed to protecting your privacy and
              ensuring your anonymity. This Privacy Policy explains how our application
              works and what limited information we handle.
            </Text>
            <Text style={styles.paragraph}>
              Our core principle is simple: We do not collect, store, or sell your personal
              information. We believe in true anonymity.
            </Text>
          </View>

          <View style={styles.section}>
            <Text style={styles.sectionTitle}>2. Information We Do NOT Collect</Text>
            <Text style={styles.paragraph}>
              We explicitly do NOT collect:
            </Text>
            <Text style={styles.bulletPoint}>• Your name or personal identity</Text>
            <Text style={styles.bulletPoint}>• Email addresses</Text>
            <Text style={styles.bulletPoint}>• Phone numbers</Text>
            <Text style={styles.bulletPoint}>• Physical addresses</Text>
            <Text style={styles.bulletPoint}>• Social media accounts</Text>
            <Text style={styles.bulletPoint}>• IP addresses for identification purposes</Text>
            <Text style={styles.bulletPoint}>• Device identifiers for tracking</Text>
            <Text style={styles.bulletPoint}>• Contact lists or address books</Text>
          </View>

          <View style={styles.section}>
            <Text style={styles.sectionTitle}>3. How Messages Work</Text>
            <Text style={styles.paragraph}>
              All messages in Anonymous Chat are:
            </Text>
            <Text style={styles.bulletPoint}>
              • Temporarily stored in encrypted form on secure servers
            </Text>
            <Text style={styles.bulletPoint}>
              • Automatically deleted based on the room's expiration settings (1-72 hours)
            </Text>
            <Text style={styles.bulletPoint}>
              • Not backed up or archived anywhere
            </Text>
            <Text style={styles.bulletPoint}>
              • Not accessible to us or any third parties
            </Text>
            <Text style={styles.paragraph}>
              Once a message expires, it is permanently deleted from our servers and
              cannot be recovered by anyone, including us.
            </Text>
          </View>

          <View style={styles.section}>
            <Text style={styles.sectionTitle}>4. Anonymous Session IDs</Text>
            <Text style={styles.paragraph}>
              To enable messaging functionality, we generate a random anonymous session ID
              for each user. This ID:
            </Text>
            <Text style={styles.bulletPoint}>
              • Is completely random and cannot be linked to your identity
            </Text>
            <Text style={styles.bulletPoint}>
              • Changes every time you reinstall the app
            </Text>
            <Text style={styles.bulletPoint}>
              • Is only used to distinguish different users in the same chat room
            </Text>
            <Text style={styles.bulletPoint}>
              • Is not stored with any personal information
            </Text>
          </View>

          <View style={styles.section}>
            <Text style={styles.sectionTitle}>5. Media Files</Text>
            <Text style={styles.paragraph}>
              When you share images or videos:
            </Text>
            <Text style={styles.bulletPoint}>
              • Files are uploaded to secure, encrypted storage
            </Text>
            <Text style={styles.bulletPoint}>
              • Files are automatically deleted when the message expires
            </Text>
            <Text style={styles.bulletPoint}>
              • Metadata (like location data) is stripped from images
            </Text>
            <Text style={styles.bulletPoint}>
              • Files are cached locally on your device for faster loading
            </Text>
          </View>

          <View style={styles.section}>
            <Text style={styles.sectionTitle}>6. Premium Subscription</Text>
            <Text style={styles.paragraph}>
              When you purchase the Premium subscription:
            </Text>
            <Text style={styles.bulletPoint}>
              • Payment is processed through Paystack, a secure payment provider
            </Text>
            <Text style={styles.bulletPoint}>
              • We only store that a payment was successful for your session
            </Text>
            <Text style={styles.bulletPoint}>
              • We do not store credit card information or payment details
            </Text>
            <Text style={styles.bulletPoint}>
              • Paystack's privacy policy applies to payment processing
            </Text>
          </View>

          <View style={styles.section}>
            <Text style={styles.sectionTitle}>7. Security Features</Text>
            <Text style={styles.paragraph}>
              We implement several security features to protect your privacy:
            </Text>
            <Text style={styles.bulletPoint}>
              • Screenshot blocking (Android only)
            </Text>
            <Text style={styles.bulletPoint}>
              • Screen recording prevention (Android only)
            </Text>
            <Text style={styles.bulletPoint}>
              • Encrypted message transmission
            </Text>
            <Text style={styles.bulletPoint}>
              • Automatic message expiration
            </Text>
            <Text style={styles.bulletPoint}>
              • No message history or archives
            </Text>
          </View>

          <View style={styles.section}>
            <Text style={styles.sectionTitle}>8. Data Retention</Text>
            <Text style={styles.paragraph}>
              We retain data for the minimum time necessary:
            </Text>
            <Text style={styles.bulletPoint}>
              • Messages: 1-72 hours (based on room settings)
            </Text>
            <Text style={styles.bulletPoint}>
              • Media files: Same as messages
            </Text>
            <Text style={styles.bulletPoint}>
              • Room codes: 72 hours maximum
            </Text>
            <Text style={styles.bulletPoint}>
              • Premium status: Until subscription period ends
            </Text>
          </View>

          <View style={styles.section}>
            <Text style={styles.sectionTitle}>9. Third-Party Services</Text>
            <Text style={styles.paragraph}>
              We use the following third-party services:
            </Text>
            <Text style={styles.bulletPoint}>
              • Supabase: For message storage and real-time communication
            </Text>
            <Text style={styles.bulletPoint}>
              • Paystack: For payment processing
            </Text>
            <Text style={styles.paragraph}>
              Each service has its own privacy policy governing data collection
              and use. We choose services that respect user privacy.
            </Text>
          </View>

          <View style={styles.section}>
            <Text style={styles.sectionTitle}>10. Your Rights</Text>
            <Text style={styles.paragraph}>
              Since we don't collect personal information, there's nothing to request,
              delete, or modify. However, you can:
            </Text>
            <Text style={styles.bulletPoint}>
              • Delete the app to remove all local data
            </Text>
            <Text style={styles.bulletPoint}>
              • Clear app data in your device settings
            </Text>
            <Text style={styles.bulletPoint}>
              • Wait for messages to automatically expire
            </Text>
          </View>

          <View style={styles.section}>
            <Text style={styles.sectionTitle}>11. Children's Privacy</Text>
            <Text style={styles.paragraph}>
              Our service is not intended for users under 13 years of age. We do not
              knowingly collect information from children. Since we don't collect personal
              information, we cannot identify users' ages.
            </Text>
          </View>

          <View style={styles.section}>
            <Text style={styles.sectionTitle}>12. International Data Transfers</Text>
            <Text style={styles.paragraph}>
              Our servers are hosted by Supabase and may be located in various countries.
              By using the app, you consent to the transfer of your data (anonymous
              session IDs and messages) to these locations.
            </Text>
          </View>

          <View style={styles.section}>
            <Text style={styles.sectionTitle}>13. Changes to This Policy</Text>
            <Text style={styles.paragraph}>
              We may update this Privacy Policy from time to time. We will notify you of
              any changes by posting the new policy in the app. Changes are effective
              when posted.
            </Text>
          </View>

          <View style={styles.section}>
            <Text style={styles.sectionTitle}>14. Contact Us</Text>
            <Text style={styles.paragraph}>
              If you have questions about this Privacy Policy, please understand that
              we cannot respond to individual inquiries as we have no way to verify
              your identity or contact you directly.
            </Text>
          </View>

          <View style={styles.footer}>
            <Text style={styles.footerText}>
              By using Anonymous Chat, you agree to this Privacy Policy.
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
