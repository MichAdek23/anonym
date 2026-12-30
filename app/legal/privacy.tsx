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
      'Manonym Privacy Policy. Learn how we protect your anonymity and handle data in our anonymous messaging platform. End-to-end encrypted, no ads and no trackers.',
    path: '/legal/privacy',
    ogType: 'article',
    keywords:
      'manonym privacy policy, anonymous messaging privacy, data protection, end-to-end encrypted chat',
  });

  return (
    <View style={styles.container}>
      {isWeb ? (
        <View style={styles.navbar}>
          <View style={[styles.navInner, isDesktop && styles.navInnerDesktop]}>
            <TouchableOpacity
              onPress={() => router.push('/')}
              style={styles.navLeft}
            >
              <Image
                source={require('@/assets/m.png')}
                style={styles.navLogo}
                resizeMode="contain"
              />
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
          <TouchableOpacity
            onPress={() => router.back()}
            style={styles.backButton}
          >
            <ArrowLeft size={24} color="#fff" />
          </TouchableOpacity>
          <Text style={styles.headerTitle}>Privacy Policy</Text>
        </View>
      )}

      <ScrollView
        style={styles.scrollView}
        showsVerticalScrollIndicator={false}
      >
        <View
          style={[styles.content, isWeb && isDesktop && styles.contentDesktop]}
        >
          <Text style={styles.lastUpdated}>
            Last Updated: December 30, 2026
          </Text>

          <View style={styles.section}>
            <Text style={styles.sectionTitle}>1. Introduction</Text>
            <Text style={styles.paragraph}>
              Manonym is built so that we know as little about you as possible.
              This policy explains what the app keeps, where, and for how long.
            </Text>
            <Text style={styles.paragraph}>
              Everything in Manonym is free. There are no ads, no analytics, no
              trackers and no payments, and we never sell data.
            </Text>
          </View>

          <View style={styles.section}>
            <Text style={styles.sectionTitle}>
              2. Information We Do NOT Collect
            </Text>
            <Text style={styles.paragraph}>We do not ask for or keep:</Text>
            <Text style={styles.bulletPoint}>
              • Your name, phone number, address or social media accounts
            </Text>
            <Text style={styles.bulletPoint}>
              • Your email address, unless you join the waitlist
            </Text>
            <Text style={styles.bulletPoint}>• Your contacts or location</Text>
            <Text style={styles.bulletPoint}>
              • Advertising or device identifiers
            </Text>
            <Text style={styles.bulletPoint}>
              • Analytics about how you use the app
            </Text>
            <Text style={styles.paragraph}>
              To stop abuse, our server counts requests using a scrambled form
              of your IP address that changes every day. It cannot be used to
              look up your activity on another day, and it is not attached to
              your messages.
            </Text>
          </View>

          <View style={styles.section}>
            <Text style={styles.sectionTitle}>3. How Messages Work</Text>
            <Text style={styles.paragraph}>
              Messages, captions, reactions, photos and videos are encrypted on
              your device before they are sent. The key comes from the room
              code, which is never sent to our server.
            </Text>
            <Text style={styles.bulletPoint}>
              • Only people who have the room code can read a room
            </Text>
            <Text style={styles.bulletPoint}>
              • We can see that an encrypted message exists, when it was sent,
              its approximate size and which anonymous member sent it, but not
              what it says
            </Text>
            <Text style={styles.bulletPoint}>
              • Everything in a room is deleted from our database when the
              room’s time runs out
            </Text>
            <Text style={styles.bulletPoint}>
              • Neither we nor anyone else can recover a room after that
            </Text>
            <Text style={styles.paragraph}>
              Anyone with the code or invite link can open the room, so share it
              only with people you trust.
            </Text>
          </View>

          <View style={styles.section}>
            <Text style={styles.sectionTitle}>4. Anonymous IDs</Text>
            <Text style={styles.paragraph}>
              Your device creates a random secret when you first use Manonym.
              For every room it makes a different ID from that secret, so the
              rooms you use cannot be linked to each other through it.
            </Text>
            <Text style={styles.bulletPoint}>
              • It is not connected to your name, phone or email
            </Text>
            <Text style={styles.bulletPoint}>
              • The secret itself stays on your device
            </Text>
            <Text style={styles.bulletPoint}>
              • Clearing the app’s data or reinstalling creates a new one
            </Text>
          </View>

          <View style={styles.section}>
            <Text style={styles.sectionTitle}>
              5. Photos, Videos and Stickers
            </Text>
            <Text style={styles.bulletPoint}>
              • Photos are re-encoded on your device before sending, which
              removes hidden details such as location
            </Text>
            <Text style={styles.bulletPoint}>
              • GIFs, stickers and videos are sent as they are, so any details
              saved inside a video file go with it to the people in the room
            </Text>
            <Text style={styles.bulletPoint}>
              • Files are encrypted on your device before upload and deleted
              with the room
            </Text>
            <Text style={styles.bulletPoint}>
              • Your own stickers stay on your device until you send one
            </Text>
            <Text style={styles.bulletPoint}>
              • On Android you can choose to let Manonym read your WhatsApp
              stickers folder. It only reads stickers, and you can withdraw
              access in Android settings
            </Text>
          </View>

          <View style={styles.section}>
            <Text style={styles.sectionTitle}>6. Security Features</Text>
            <Text style={styles.bulletPoint}>
              • End-to-end encryption with keys our server never receives
            </Text>
            <Text style={styles.bulletPoint}>
              • Screenshots and screen recording are blocked in the Android and
              iPhone apps. Browsers do not allow websites to do this
            </Text>
            <Text style={styles.bulletPoint}>
              • Rooms and everything in them expire automatically
            </Text>
            <Text style={styles.bulletPoint}>
              • Limits on repeated requests to prevent abuse
            </Text>
            <Text style={styles.paragraph}>
              No app can stop someone from photographing a screen with another
              device or repeating what you said.
            </Text>
          </View>

          <View style={styles.section}>
            <Text style={styles.sectionTitle}>7. Data on Your Device</Text>
            <Text style={styles.paragraph}>
              Manonym keeps the following on your device:
            </Text>
            <Text style={styles.bulletPoint}>• Your random device secret</Text>
            <Text style={styles.bulletPoint}>
              • The codes and names of your rooms and personal links
            </Text>
            <Text style={styles.bulletPoint}>
              • Recent messages and media, so you can open them offline
            </Text>
            <Text style={styles.bulletPoint}>
              • Messages waiting to be sent
            </Text>
            <Text style={styles.bulletPoint}>• Your own stickers</Text>
            <Text style={styles.paragraph}>
              Rooms are removed from your device after they expire. You can
              erase everything at once in Settings.
            </Text>
          </View>

          <View style={styles.section}>
            <Text style={styles.sectionTitle}>8. Data Retention</Text>
            <Text style={styles.bulletPoint}>
              • Rooms, messages, reactions and files: until the room expires,
              then deleted automatically, usually within a few minutes
            </Text>
            <Text style={styles.bulletPoint}>
              • Personal links: until they expire, at most 72 hours
            </Text>
            <Text style={styles.bulletPoint}>
              • Request counters used to prevent abuse: at most two days
            </Text>
            <Text style={styles.bulletPoint}>
              • Waitlist entries: until launch or until you ask us to remove
              them
            </Text>
          </View>

          <View style={styles.section}>
            <Text style={styles.sectionTitle}>9. Where Manonym Runs</Text>
            <Text style={styles.paragraph}>
              Two companies run the servers Manonym needs:
            </Text>
            <Text style={styles.bulletPoint}>
              • Vercel: hosts the website and the server. Like any web host, it
              processes your IP address to deliver the service and may keep
              technical logs for a limited time
            </Text>
            <Text style={styles.bulletPoint}>
              • MongoDB: stores the encrypted rooms until they expire
            </Text>
            <Text style={styles.paragraph}>
              Neither can read your messages. There are no advertising,
              analytics, payment or GIF services in the app.
            </Text>
          </View>

          <View style={styles.section}>
            <Text style={styles.sectionTitle}>10. Blocking and Reporting</Text>
            <Text style={styles.bulletPoint}>
              • Blocking happens only on your device. Neither we nor the other
              person is told
            </Text>
            <Text style={styles.bulletPoint}>
              • A report sends us the text of the message you chose, your reason
              and the room’s ID. It does not say who reported it or who wrote
              it, and pictures and videos are not included
            </Text>
            <Text style={styles.bulletPoint}>
              • We use reports to remove rooms that break our Terms, and delete
              them after 30 days
            </Text>
          </View>

          <View style={styles.section}>
            <Text style={styles.sectionTitle}>11. Waitlist Data</Text>
            <Text style={styles.paragraph}>
              If you sign up for our waitlist:
            </Text>
            <Text style={styles.bulletPoint}>
              • We collect your name and email address
            </Text>
            <Text style={styles.bulletPoint}>
              • This information is used solely to notify you about product
              availability
            </Text>
            <Text style={styles.bulletPoint}>
              • We do not share waitlist data with third parties
            </Text>
            <Text style={styles.bulletPoint}>
              • You can request removal from the waitlist at any time
            </Text>
          </View>

          <View style={styles.section}>
            <Text style={styles.sectionTitle}>12. Your Choices</Text>
            <Text style={styles.bulletPoint}>
              • Erase all Manonym data from your device in Settings
            </Text>
            <Text style={styles.bulletPoint}>
              • Turn off a personal link at any time
            </Text>
            <Text style={styles.bulletPoint}>
              • Let a room expire, which deletes it for everyone
            </Text>
            <Text style={styles.bulletPoint}>
              • Ask to be removed from the waitlist
            </Text>
            <Text style={styles.paragraph}>
              We cannot look up or export your messages, because we cannot tell
              which ones are yours or read them.
            </Text>
          </View>

          <View style={styles.section}>
            <Text style={styles.sectionTitle}>13. Device Permissions</Text>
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
              All permissions are optional. If denied, the app continues to
              function but certain media features will be unavailable. We do not
              access your camera, photos, or microphone for any purpose other
              than the features you explicitly use.
            </Text>
          </View>

          <View style={styles.section}>
            <Text style={styles.sectionTitle}>14. Children's Privacy</Text>
            <Text style={styles.paragraph}>
              Our service is not intended for users under 13 years of age. We do
              not knowingly collect information from children. Since we don't
              collect personal information, we cannot identify users' ages.
            </Text>
          </View>

          <View style={styles.section}>
            <Text style={styles.sectionTitle}>
              15. International Data Transfers
            </Text>
            <Text style={styles.paragraph}>
              Our server and database providers may process the encrypted data
              described above in countries other than yours.
            </Text>
          </View>

          <View style={styles.section}>
            <Text style={styles.sectionTitle}>16. Changes to This Policy</Text>
            <Text style={styles.paragraph}>
              We may update this Privacy Policy from time to time. We will
              notify you of any changes by posting the new policy in the app.
              Changes are effective when posted.
            </Text>
          </View>

          <View style={styles.section}>
            <Text style={styles.sectionTitle}>17. Contact Us</Text>
            <Text style={styles.paragraph}>
              If you have questions about this Privacy Policy, please understand
              that we cannot respond to individual inquiries as we have no way
              to verify your identity or contact you directly.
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
