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
      'Manonym Privacy Policy. Learn how we protect your anonymity and handle data in our anonymous messaging platform. No personal data collected, transparent ad-supported model, your conversations stay private.',
    path: '/legal/privacy',
    ogType: 'article',
    keywords: 'manonym privacy policy, anonymous messaging privacy, data protection, ad-supported privacy app',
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
          <Text style={styles.lastUpdated}>Last Updated: March 2, 2026</Text>

          <View style={styles.section}>
            <Text style={styles.sectionTitle}>1. Introduction</Text>
            <Text style={styles.paragraph}>
              Welcome to Manonym. We are committed to protecting your privacy and
              ensuring your anonymity. This Privacy Policy explains how our application
              works and what limited information we handle.
            </Text>
            <Text style={styles.paragraph}>
              Our core principle is simple: We do not collect, store, or sell your personal
              information. We never read, analyse, or monetise your conversations.
              Manonym is ad-supported on the web (free tier), but your chat content
              is never used for ad targeting. Premium users enjoy a completely ad-free
              experience.
            </Text>
          </View>

          <View style={styles.section}>
            <Text style={styles.sectionTitle}>2. Information We Do NOT Collect</Text>
            <Text style={styles.paragraph}>
              We explicitly do NOT collect:
            </Text>
            <Text style={styles.bulletPoint}>• Your name or personal identity</Text>
            <Text style={styles.bulletPoint}>• Email addresses (except optionally for payment receipts)</Text>
            <Text style={styles.bulletPoint}>• Phone numbers</Text>
            <Text style={styles.bulletPoint}>• Physical addresses</Text>
            <Text style={styles.bulletPoint}>• Social media accounts</Text>
            <Text style={styles.bulletPoint}>• IP addresses for identification purposes</Text>
            <Text style={styles.bulletPoint}>• Device identifiers for tracking</Text>
            <Text style={styles.bulletPoint}>• Contact lists or address books</Text>
            <Text style={styles.bulletPoint}>• Usage analytics or behavioural data</Text>
          </View>

          <View style={styles.section}>
            <Text style={styles.sectionTitle}>3. How Messages Work</Text>
            <Text style={styles.paragraph}>
              Manonym supports text messages, image and video sharing, GIFs, stickers,
              emoji reactions, and message replies. All messages in Manonym are:
            </Text>
            <Text style={styles.bulletPoint}>
              • Temporarily stored in encrypted form on secure servers
            </Text>
            <Text style={styles.bulletPoint}>
              • Automatically deleted based on the room's expiration settings
            </Text>
            <Text style={styles.bulletPoint}>
              • Not backed up or archived anywhere
            </Text>
            <Text style={styles.bulletPoint}>
              • Not accessible to us or any third parties
            </Text>
            <Text style={styles.paragraph}>
              Once a message expires, it is permanently deleted from our servers and
              cannot be recovered by anyone, including us. Reactions and replies
              associated with expired messages are also permanently removed.
            </Text>
          </View>

          <View style={styles.section}>
            <Text style={styles.sectionTitle}>4. Anonymous Session IDs</Text>
            <Text style={styles.paragraph}>
              To enable messaging functionality, we generate a random anonymous session ID
              and device ID for each installation using cryptographically secure random
              bytes. These IDs:
            </Text>
            <Text style={styles.bulletPoint}>
              • Are completely random and cannot be linked to your identity
            </Text>
            <Text style={styles.bulletPoint}>
              • Change every time you reinstall the app
            </Text>
            <Text style={styles.bulletPoint}>
              • Are only used to distinguish different users in the same chat room
            </Text>
            <Text style={styles.bulletPoint}>
              • Are stored locally on your device and not associated with any personal information
            </Text>
          </View>

          <View style={styles.section}>
            <Text style={styles.sectionTitle}>5. Media Files</Text>
            <Text style={styles.paragraph}>
              When you share images, videos, GIFs, or stickers:
            </Text>
            <Text style={styles.bulletPoint}>
              • Images and videos are uploaded to secure, encrypted storage
            </Text>
            <Text style={styles.bulletPoint}>
              • Files are automatically deleted when the room expires
            </Text>
            <Text style={styles.bulletPoint}>
              • Metadata (such as location data) is stripped from images before uploading
            </Text>
            <Text style={styles.bulletPoint}>
              • Media files are cached locally on your device for up to 7 days for faster loading
            </Text>
            <Text style={styles.bulletPoint}>
              • GIFs are sourced from the GIPHY API and cached locally on your device
            </Text>
            <Text style={styles.bulletPoint}>
              • Media editing tools (cropping, drawing, text overlays, video trimming) process content locally on your device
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
              • An email address is required by Paystack for your payment receipt only
            </Text>
            <Text style={styles.bulletPoint}>
              • We store only that a payment was successful and the associated Paystack transaction reference for your session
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
              • Screenshot and screen recording prevention on iOS and Android
            </Text>
            <Text style={styles.bulletPoint}>
              • Encrypted message transmission via HTTPS
            </Text>
            <Text style={styles.bulletPoint}>
              • Automatic message and media expiration
            </Text>
            <Text style={styles.bulletPoint}>
              • No message history or archives
            </Text>
            <Text style={styles.bulletPoint}>
              • Rate limiting to prevent abuse
            </Text>
            <Text style={styles.bulletPoint}>
              • Cryptographically secure session ID generation
            </Text>
          </View>

          <View style={styles.section}>
            <Text style={styles.sectionTitle}>8. Local Data Storage</Text>
            <Text style={styles.paragraph}>
              Manonym stores the following data locally on your device:
            </Text>
            <Text style={styles.bulletPoint}>
              • Your anonymous session ID and device ID
            </Text>
            <Text style={styles.bulletPoint}>
              • Cached messages and room data for offline access
            </Text>
            <Text style={styles.bulletPoint}>
              • Pending messages queued for delivery when offline
            </Text>
            <Text style={styles.bulletPoint}>
              • Cached media files (automatically expire after 7 days)
            </Text>
            <Text style={styles.bulletPoint}>
              • Cached GIFs and recently used stickers
            </Text>
            <Text style={styles.bulletPoint}>
              • Premium subscription status
            </Text>
            <Text style={styles.paragraph}>
              All local data can be removed by uninstalling the app or clearing
              app data in your device settings.
            </Text>
          </View>

          <View style={styles.section}>
            <Text style={styles.sectionTitle}>9. Data Retention</Text>
            <Text style={styles.paragraph}>
              We retain data for the minimum time necessary:
            </Text>
            <Text style={styles.bulletPoint}>
              • Messages and reactions: Based on room expiration settings, then permanently deleted
            </Text>
            <Text style={styles.bulletPoint}>
              • Media files: Deleted when the associated room expires
            </Text>
            <Text style={styles.bulletPoint}>
              • Room codes: Deleted when the room expires
            </Text>
            <Text style={styles.bulletPoint}>
              • Premium status: Until subscription period ends
            </Text>
            <Text style={styles.bulletPoint}>
              • Waitlist entries: Name and email retained until product launch
            </Text>
            <Text style={styles.paragraph}>
              Expired rooms, messages, and associated media are automatically cleaned up
              by scheduled server-side processes.
            </Text>
          </View>

          <View style={styles.section}>
            <Text style={styles.sectionTitle}>10. Third-Party Services</Text>
            <Text style={styles.paragraph}>
              We use the following third-party services:
            </Text>
            <Text style={styles.bulletPoint}>
              • Supabase: For database storage, real-time communication, file storage, and server-side functions
            </Text>
            <Text style={styles.bulletPoint}>
              • Paystack: For payment processing
            </Text>
            <Text style={styles.bulletPoint}>
              • GIPHY: For providing GIF and sticker content within chat
            </Text>
            <Text style={styles.bulletPoint}>
              • Google AdSense: For displaying advertisements on the web version to non-premium users
            </Text>
            <Text style={styles.paragraph}>
              Each service has its own privacy policy governing data collection
              and use. Google AdSense may use cookies and tracking technologies
              on the web version of the application. We choose services that
              respect user privacy.
            </Text>
          </View>

          <View style={styles.section}>
            <Text style={styles.sectionTitle}>11. Advertising</Text>
            <Text style={styles.paragraph}>
              Manonym is ad-supported on the web version to keep the service free.
              We believe in being transparent about how this works:
            </Text>
            <Text style={styles.bulletPoint}>
              • Ads are served by Google AdSense on the web version only
            </Text>
            <Text style={styles.bulletPoint}>
              • Manonym never shares your chat content, message data, or room
              activity with Google or any advertiser
            </Text>
            <Text style={styles.bulletPoint}>
              • Google AdSense may use cookies, device identifiers, and browsing
              data to serve personalised ads according to Google's own privacy
              policies
            </Text>
            <Text style={styles.bulletPoint}>
              • This tracking is performed by Google, not by Manonym — we do not
              receive, store, or have access to any data Google collects through ads
            </Text>
            <Text style={styles.bulletPoint}>
              • No ads are displayed on iOS or Android native apps
            </Text>
            <Text style={styles.bulletPoint}>
              • Premium subscribers see no ads on any platform, removing all
              third-party tracking from their experience
            </Text>
            <Text style={styles.paragraph}>
              In summary: Manonym never reads your chats or uses your conversations
              for advertising. Google may track general browsing behaviour through its
              ad network independently. If you want a completely tracker-free
              experience, upgrading to Premium removes all ads and associated
              third-party scripts.
            </Text>
          </View>

          <View style={styles.section}>
            <Text style={styles.sectionTitle}>12. Waitlist Data</Text>
            <Text style={styles.paragraph}>
              If you sign up for our waitlist:
            </Text>
            <Text style={styles.bulletPoint}>
              • We collect your name and email address
            </Text>
            <Text style={styles.bulletPoint}>
              • This information is used solely to notify you about product availability
            </Text>
            <Text style={styles.bulletPoint}>
              • We do not share waitlist data with third parties
            </Text>
            <Text style={styles.bulletPoint}>
              • You can request removal from the waitlist at any time
            </Text>
          </View>

          <View style={styles.section}>
            <Text style={styles.sectionTitle}>13. Your Rights</Text>
            <Text style={styles.paragraph}>
              Since we don't collect personal information during normal use, there's
              nothing to request, delete, or modify. However, you can:
            </Text>
            <Text style={styles.bulletPoint}>
              • Delete the app to remove all local data including cached messages and media
            </Text>
            <Text style={styles.bulletPoint}>
              • Clear app data in your device settings
            </Text>
            <Text style={styles.bulletPoint}>
              • Wait for messages to automatically expire and be permanently deleted
            </Text>
            <Text style={styles.bulletPoint}>
              • Request removal of your waitlist entry if you signed up
            </Text>
            <Text style={styles.bulletPoint}>
              • Upgrade to Premium to remove all ads and associated third-party
              tracking from your experience
            </Text>
            <Text style={styles.bulletPoint}>
              • Use your browser's cookie settings or ad personalisation controls
              to manage Google's ad tracking independently
            </Text>
          </View>

          <View style={styles.section}>
            <Text style={styles.sectionTitle}>14. Device Permissions</Text>
            <Text style={styles.paragraph}>
              Manonym may request the following device permissions:
            </Text>
            <Text style={styles.bulletPoint}>
              • Camera: To take photos and videos for sharing in chat
            </Text>
            <Text style={styles.bulletPoint}>
              • Photo Library: To select existing images and videos for sharing
            </Text>
            <Text style={styles.bulletPoint}>
              • Microphone: Required for video recording
            </Text>
            <Text style={styles.paragraph}>
              All permissions are optional. If denied, the app continues to function
              but certain media features will be unavailable. We do not access your
              camera, photos, or microphone for any purpose other than the features
              you explicitly use.
            </Text>
          </View>

          <View style={styles.section}>
            <Text style={styles.sectionTitle}>15. Children's Privacy</Text>
            <Text style={styles.paragraph}>
              Our service is not intended for users under 13 years of age. We do not
              knowingly collect information from children. Since we don't collect personal
              information, we cannot identify users' ages.
            </Text>
          </View>

          <View style={styles.section}>
            <Text style={styles.sectionTitle}>16. International Data Transfers</Text>
            <Text style={styles.paragraph}>
              Our servers are hosted by Supabase and may be located in various countries.
              By using the app, you consent to the transfer of your data (anonymous
              session IDs and messages) to these locations.
            </Text>
          </View>

          <View style={styles.section}>
            <Text style={styles.sectionTitle}>17. Changes to This Policy</Text>
            <Text style={styles.paragraph}>
              We may update this Privacy Policy from time to time. We will notify you of
              any changes by posting the new policy in the app. Changes are effective
              when posted.
            </Text>
          </View>

          <View style={styles.section}>
            <Text style={styles.sectionTitle}>18. Contact Us</Text>
            <Text style={styles.paragraph}>
              If you have questions about this Privacy Policy, please understand that
              we cannot respond to individual inquiries as we have no way to verify
              your identity or contact you directly.
            </Text>
          </View>

          <View style={styles.footer}>
            <Text style={styles.footerText}>
              By using Manonym, you agree to this Privacy Policy.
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
