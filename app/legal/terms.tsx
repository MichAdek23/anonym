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

export default function TermsOfServiceScreen() {
  const router = useRouter();
  const { width } = useWindowDimensions();
  const isWeb = Platform.OS === 'web';
  const isDesktop = width >= 768;

  useSEO({
    title: 'Terms of Service',
    description:
      'Manonym Terms of Service. Read the terms and conditions for using our anonymous messaging platform including user responsibilities and service guidelines.',
    path: '/legal/terms',
    ogType: 'article',
    keywords:
      'manonym terms of service, anonymous chat terms, messaging app terms and conditions',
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
                <Text style={styles.pageBadgeText}>Terms of Service</Text>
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
          <Text style={styles.headerTitle}>Terms of Service</Text>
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
            <Text style={styles.sectionTitle}>1. Acceptance of Terms</Text>
            <Text style={styles.paragraph}>
              By downloading, installing, or using Manonym, you agree to be
              bound by these Terms of Service. If you do not agree to these
              terms, do not use the application.
            </Text>
            <Text style={styles.paragraph}>
              These terms constitute a legally binding agreement between you and
              Manonym. We reserve the right to modify these terms at any time.
            </Text>
          </View>

          <View style={styles.section}>
            <Text style={styles.sectionTitle}>2. Description of Service</Text>
            <Text style={styles.paragraph}>
              Manonym is a privacy-focused messaging application that allows
              users to communicate anonymously. It is free, with no ads and no
              paid features. Key features include:
            </Text>
            <Text style={styles.bulletPoint}>
              • Anonymous messaging without registration or account creation
            </Text>
            <Text style={styles.bulletPoint}>
              • Rooms that delete themselves after 1 to 72 hours
            </Text>
            <Text style={styles.bulletPoint}>
              • End-to-end encrypted messages, photos and videos
            </Text>
            <Text style={styles.bulletPoint}>
              • Screenshot and screen recording blocking in the Android and
              iPhone apps, but not in web browsers
            </Text>
            <Text style={styles.bulletPoint}>
              • Sharing photos, videos, GIFs and stickers, including your
              WhatsApp stickers on Android if you allow it
            </Text>
            <Text style={styles.bulletPoint}>
              • Cropping photos and adding captions before sending
            </Text>
            <Text style={styles.bulletPoint}>
              • Reactions, replies and exporting messages as a watermarked image
            </Text>
            <Text style={styles.bulletPoint}>
              • Room-based conversations with shareable codes and QR code
              invitations
            </Text>
            <Text style={styles.bulletPoint}>
              • Personal links that let people write to you without saying who
              they are
            </Text>
            <Text style={styles.bulletPoint}>
              • Offline message queuing and automatic sync
            </Text>
            <Text style={styles.bulletPoint}>• Real-time message delivery</Text>
          </View>

          <View style={styles.section}>
            <Text style={styles.sectionTitle}>3. User Responsibilities</Text>
            <Text style={styles.paragraph}>
              You agree to use Manonym responsibly and lawfully. You must NOT:
            </Text>
            <Text style={styles.bulletPoint}>
              • Use the service for any illegal activities
            </Text>
            <Text style={styles.bulletPoint}>
              • Share content that violates laws or regulations
            </Text>
            <Text style={styles.bulletPoint}>
              • Harass, threaten, or harm other users
            </Text>
            <Text style={styles.bulletPoint}>
              • Share child sexual abuse material (CSAM)
            </Text>
            <Text style={styles.bulletPoint}>
              • Distribute malware, viruses, or harmful code
            </Text>
            <Text style={styles.bulletPoint}>
              • Attempt to hack, compromise, or disrupt the service
            </Text>
            <Text style={styles.bulletPoint}>
              • Impersonate others or misrepresent your identity
            </Text>
            <Text style={styles.bulletPoint}>
              • Spam or send unsolicited commercial messages
            </Text>
            <Text style={styles.bulletPoint}>
              • Violate intellectual property rights
            </Text>
            <Text style={styles.bulletPoint}>
              • Use the service to facilitate crime or terrorism
            </Text>
            <Text style={styles.bulletPoint}>
              • Attempt to circumvent rate limiting or abuse prevention measures
            </Text>
          </View>

          <View style={styles.section}>
            <Text style={styles.sectionTitle}>4. Prohibited Content</Text>
            <Text style={styles.paragraph}>
              The following types of content are strictly prohibited:
            </Text>
            <Text style={styles.bulletPoint}>
              • Child sexual abuse material (CSAM)
            </Text>
            <Text style={styles.bulletPoint}>
              • Content promoting violence or terrorism
            </Text>
            <Text style={styles.bulletPoint}>
              • Non-consensual intimate imagery
            </Text>
            <Text style={styles.bulletPoint}>
              • Content that promotes self-harm or suicide
            </Text>
            <Text style={styles.bulletPoint}>
              • Hate speech or discriminatory content
            </Text>
            <Text style={styles.bulletPoint}>
              • Illegal drugs or controlled substances
            </Text>
            <Text style={styles.bulletPoint}>
              • Stolen goods or fraudulent content
            </Text>
            <Text style={styles.paragraph}>
              You can block people and report messages by holding a message in a
              chat. We review reports and remove rooms that break these terms.
            </Text>
            <Text style={styles.paragraph}>
              Messages are end-to-end encrypted, so we cannot read or monitor
              them unless someone reports a message to us. We will cooperate
              with law enforcement when legally required, but we can only
              provide what we hold, which does not include readable messages or
              room codes.
            </Text>
          </View>

          <View style={styles.section}>
            <Text style={styles.sectionTitle}>5. Age Requirements</Text>
            <Text style={styles.paragraph}>
              You must be at least 13 years old to use Manonym. If you are under
              18, you must have permission from a parent or guardian. We do not
              knowingly collect information from children under 13.
            </Text>
            <Text style={styles.paragraph}>
              By using the service, you represent and warrant that you meet
              these age requirements.
            </Text>
          </View>

          <View style={styles.section}>
            <Text style={styles.sectionTitle}>6. Account and Sessions</Text>
            <Text style={styles.paragraph}>
              Manonym does not require account creation. Instead:
            </Text>
            <Text style={styles.bulletPoint}>
              • Each installation creates a random secret that identifies it
              anonymously
            </Text>
            <Text style={styles.bulletPoint}>
              • You are responsible for maintaining your device security
            </Text>
            <Text style={styles.bulletPoint}>
              • Anyone with a room’s code or invite link can read it, so share
              them only with people you trust
            </Text>
            <Text style={styles.bulletPoint}>
              • We cannot recover lost room codes or messages, because we never
              receive the codes
            </Text>
            <Text style={styles.bulletPoint}>
              • Reinstalling the app generates a new session, and your previous
              session data cannot be recovered
            </Text>
          </View>

          <View style={styles.section}>
            <Text style={styles.sectionTitle}>7. Message Expiration</Text>
            <Text style={styles.paragraph}>
              All messages in Manonym are temporary:
            </Text>
            <Text style={styles.bulletPoint}>
              • Messages automatically expire based on room settings configured
              at room creation
            </Text>
            <Text style={styles.bulletPoint}>
              • Once expired, messages, reactions, replies, and associated media
              are permanently deleted
            </Text>
            <Text style={styles.bulletPoint}>
              • We cannot recover expired messages under any circumstances
            </Text>
            <Text style={styles.bulletPoint}>
              • You are responsible for saving important information before it
              expires, and other people in a room can save or export what you
              send
            </Text>
            <Text style={styles.bulletPoint}>
              • Our database removes expired rooms and their contents
              automatically, usually within a few minutes
            </Text>
          </View>

          <View style={styles.section}>
            <Text style={styles.sectionTitle}>8. Rate Limiting</Text>
            <Text style={styles.paragraph}>
              To maintain service quality and prevent abuse, Manonym enforces
              rate limits on certain actions including room creation. Exceeding
              these limits may temporarily restrict your ability to use certain
              features. Limits reset automatically.
            </Text>
          </View>

          <View style={styles.section}>
            <Text style={styles.sectionTitle}>9. Service Availability</Text>
            <Text style={styles.paragraph}>
              We strive to provide reliable service, but we cannot guarantee:
            </Text>
            <Text style={styles.bulletPoint}>
              • Uninterrupted or error-free operation
            </Text>
            <Text style={styles.bulletPoint}>
              • That the service will be available at all times
            </Text>
            <Text style={styles.bulletPoint}>
              • That messages will always be delivered
            </Text>
            <Text style={styles.bulletPoint}>
              • That offline-queued messages will always sync successfully
            </Text>
            <Text style={styles.bulletPoint}>
              • That the service will meet your specific requirements
            </Text>
            <Text style={styles.paragraph}>
              We reserve the right to modify, suspend, or discontinue any part
              of the service at any time without notice.
            </Text>
          </View>

          <View style={styles.section}>
            <Text style={styles.sectionTitle}>10. Intellectual Property</Text>
            <Text style={styles.paragraph}>
              Manonym’s source code is available under the MIT Licence, which
              lets you use, change and share it. The licence covers the code
              only. The Manonym name and logo are not part of it.
            </Text>
            <Text style={styles.paragraph}>
              You keep ownership of content you share through the service. By
              sharing content, you allow us to store and send it, in encrypted
              form, only as needed to run the service.
            </Text>
          </View>

          <View style={styles.section}>
            <Text style={styles.sectionTitle}>11. Disclaimers</Text>
            <Text style={styles.paragraph}>
              MANONYM IS PROVIDED "AS IS" AND "AS AVAILABLE" WITHOUT WARRANTIES
              OF ANY KIND, EITHER EXPRESS OR IMPLIED.
            </Text>
            <Text style={styles.paragraph}>
              We disclaim all warranties, including:
            </Text>
            <Text style={styles.bulletPoint}>
              • Merchantability and fitness for a particular purpose
            </Text>
            <Text style={styles.bulletPoint}>
              • Non-infringement of third-party rights
            </Text>
            <Text style={styles.bulletPoint}>
              • Security or accuracy of the service
            </Text>
            <Text style={styles.bulletPoint}>
              • That the service will be error-free or virus-free
            </Text>
            <Text style={styles.bulletPoint}>
              • That screenshot or screen recording prevention will be effective
              in all circumstances
            </Text>
          </View>

          <View style={styles.section}>
            <Text style={styles.sectionTitle}>12. Limitation of Liability</Text>
            <Text style={styles.paragraph}>
              TO THE MAXIMUM EXTENT PERMITTED BY LAW, WE SHALL NOT BE LIABLE
              FOR:
            </Text>
            <Text style={styles.bulletPoint}>
              • Any indirect, incidental, or consequential damages
            </Text>
            <Text style={styles.bulletPoint}>
              • Loss of data, profits, or business opportunities
            </Text>
            <Text style={styles.bulletPoint}>
              • Damages resulting from unauthorized access to your device
            </Text>
            <Text style={styles.bulletPoint}>
              • Content shared by other users
            </Text>
            <Text style={styles.bulletPoint}>
              • Service interruptions or data loss
            </Text>
            <Text style={styles.bulletPoint}>
              • Loss of messages due to expiration, network issues, or offline
              sync failures
            </Text>
            <Text style={styles.paragraph}>
              Manonym is provided free of charge, and our total liability shall
              not exceed the amount you paid to use it.
            </Text>
          </View>

          <View style={styles.section}>
            <Text style={styles.sectionTitle}>13. Indemnification</Text>
            <Text style={styles.paragraph}>
              You agree to indemnify and hold harmless Manonym from any claims,
              damages, losses, and expenses (including legal fees) arising from:
            </Text>
            <Text style={styles.bulletPoint}>• Your use of the service</Text>
            <Text style={styles.bulletPoint}>
              • Your violation of these terms
            </Text>
            <Text style={styles.bulletPoint}>
              • Your violation of any laws or rights of third parties
            </Text>
            <Text style={styles.bulletPoint}>
              • Content you share through the service
            </Text>
          </View>

          <View style={styles.section}>
            <Text style={styles.sectionTitle}>14. Termination</Text>
            <Text style={styles.paragraph}>We reserve the right to:</Text>
            <Text style={styles.bulletPoint}>
              • Suspend or terminate your access at any time for any reason
            </Text>
            <Text style={styles.bulletPoint}>
              • Remove rooms that violate these terms
            </Text>
            <Text style={styles.bulletPoint}>
              • Block connections that abuse the service
            </Text>
            <Text style={styles.bulletPoint}>
              • Report illegal activities to law enforcement
            </Text>
            <Text style={styles.paragraph}>
              You may stop using the service at any time by uninstalling the
              application.
            </Text>
          </View>

          <View style={styles.section}>
            <Text style={styles.sectionTitle}>15. Governing Law</Text>
            <Text style={styles.paragraph}>
              These Terms of Service are governed by the laws of the Federal
              Republic of Nigeria. Any disputes shall be resolved in Nigerian
              courts.
            </Text>
          </View>

          <View style={styles.section}>
            <Text style={styles.sectionTitle}>16. Changes to Terms</Text>
            <Text style={styles.paragraph}>
              We may update these Terms of Service at any time. Continued use of
              the service after changes constitutes acceptance of the new terms.
              Material changes will be communicated through the app.
            </Text>
          </View>

          <View style={styles.section}>
            <Text style={styles.sectionTitle}>17. Severability</Text>
            <Text style={styles.paragraph}>
              If any provision of these terms is found to be unenforceable, the
              remaining provisions will continue in full force and effect.
            </Text>
          </View>

          <View style={styles.section}>
            <Text style={styles.sectionTitle}>18. Entire Agreement</Text>
            <Text style={styles.paragraph}>
              These Terms of Service, along with our Privacy Policy, constitute
              the entire agreement between you and Manonym.
            </Text>
          </View>

          <View style={styles.footer}>
            <Text style={styles.footerText}>
              By using Manonym, you acknowledge that you have read, understood,
              and agree to be bound by these Terms of Service.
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
