import {
  Image,
  Platform,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  View,
} from 'react-native';
import { useRouter } from 'expo-router';
import { ArrowLeft } from 'lucide-react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { colors } from '@/lib/theme';

export interface LegalSection {
  title: string;
  /** Paragraphs; those that start with "•" are shown as list items. */
  text: string[];
}

interface LegalPageProps {
  title: string;
  updated: string;
  sections: LegalSection[];
}

export function LegalPage({ title, updated, sections }: LegalPageProps) {
  const router = useRouter();
  const back = () => (router.canGoBack() ? router.back() : router.replace('/'));
  return (
    <SafeAreaView style={styles.screen} edges={['top', 'left', 'right']}>
      <View style={styles.bar}>
        <Pressable
          style={styles.back}
          onPress={back}
          accessibilityRole="button"
          accessibilityLabel="Back"
        >
          <ArrowLeft size={24} color={colors.text} />
        </Pressable>
        <Image
          source={require('@/assets/m.png')}
          style={styles.logo}
          resizeMode="contain"
        />
        <Text style={styles.brand}>Manonym</Text>
      </View>
      <ScrollView contentContainerStyle={styles.scroll}>
        <View style={styles.content}>
          <Text style={styles.title} accessibilityRole="header">
            {title}
          </Text>
          <Text style={styles.updated}>Last updated: {updated}</Text>
          {sections.map((section) => (
            <View key={section.title} style={styles.section}>
              <Text
                style={styles.heading}
                accessibilityRole="header"
                aria-level={Platform.OS === 'web' ? 2 : undefined}
              >
                {section.title}
              </Text>
              {section.text.map((text) => (
                <Text
                  key={text}
                  style={[styles.text, text.startsWith('•') && styles.item]}
                >
                  {text}
                </Text>
              ))}
            </View>
          ))}
        </View>
      </ScrollView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  screen: { flex: 1, backgroundColor: colors.bg },
  bar: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    height: 60,
    paddingHorizontal: 10,
    borderBottomWidth: 1,
    borderBottomColor: colors.border,
  },
  back: {
    width: 44,
    height: 44,
    alignItems: 'center',
    justifyContent: 'center',
  },
  logo: { width: 30, height: 30 },
  brand: { color: colors.text, fontSize: 18, fontWeight: '700' },
  scroll: { alignItems: 'center', padding: 20, paddingBottom: 60 },
  content: { width: '100%', maxWidth: 720 },
  title: { color: colors.text, fontSize: 28, fontWeight: '800', marginTop: 12 },
  updated: { color: colors.textMuted, fontSize: 14, marginTop: 6 },
  section: { marginTop: 28 },
  heading: { color: colors.text, fontSize: 19, fontWeight: '700' },
  text: {
    color: colors.textMuted,
    fontSize: 16,
    lineHeight: 24,
    marginTop: 10,
  },
  item: { paddingLeft: 12 },
});
