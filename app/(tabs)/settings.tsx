import { ReactNode, useState } from 'react';
import {
  Platform,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  View,
} from 'react-native';
import Constants from 'expo-constants';
import { useRouter } from 'expo-router';
import {
  ChevronRight,
  Lock,
  Scale,
  ShieldCheck,
  Trash2,
} from 'lucide-react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { ScreenHeader } from '@/components/ui/ScreenHeader';
import { eraseEverything } from '@/lib/rooms';
import { colors } from '@/lib/theme';
import { Toast } from '@/lib/toast';

export default function SettingsScreen() {
  const router = useRouter();
  const [confirming, setConfirming] = useState(false);

  const erase = async () => {
    setConfirming(false);
    await eraseEverything();
    Toast.quick('Erased', 'This device no longer has any rooms or links.');
  };

  return (
    <SafeAreaView style={styles.container} edges={['top', 'left', 'right']}>
      <ScrollView contentContainerStyle={styles.scroll}>
        <View style={styles.content}>
          <ScreenHeader title="Settings" back={Platform.OS === 'web'} />

          <Text style={styles.heading}>Privacy</Text>
          <View style={styles.group}>
            {Platform.OS !== 'web' && (
              <View style={[styles.row, styles.divided]}>
                <ShieldCheck size={20} color={colors.primary} />
                <View style={styles.flex}>
                  <Text style={styles.label}>Screenshots are blocked</Text>
                  <Text style={styles.hint}>
                    Nobody can take a screenshot or record the screen in the
                    Manonym app.
                  </Text>
                </View>
              </View>
            )}
            {confirming ? (
              <View style={styles.confirm}>
                <Text style={styles.label}>
                  Erase everything on this device?
                </Text>
                <Text style={styles.hint}>
                  You’ll lose access to your rooms and DM links. Others in those
                  rooms keep them until the timer runs out.
                </Text>
                <View style={styles.buttons}>
                  <Pressable
                    style={styles.button}
                    onPress={() => setConfirming(false)}
                    accessibilityRole="button"
                  >
                    <Text style={styles.label}>Cancel</Text>
                  </Pressable>
                  <Pressable
                    style={[styles.button, styles.dangerButton]}
                    onPress={erase}
                    accessibilityRole="button"
                  >
                    <Text style={[styles.label, styles.danger]}>Erase</Text>
                  </Pressable>
                </View>
              </View>
            ) : (
              <Row
                icon={<Trash2 size={20} color={colors.danger} />}
                label="Erase this device’s data"
                danger
                onPress={() => setConfirming(true)}
              />
            )}
          </View>

          <Text style={styles.heading}>How it works</Text>
          <View style={[styles.group, styles.about]}>
            <Text style={styles.aboutText}>
              Messages, photos and videos are encrypted on your device with a
              key made from the room code. The server stores only scrambled data
              and deletes it when the room’s timer runs out.
            </Text>
            <Text style={styles.aboutText}>
              Anyone who has the code can read the room, and no app can stop
              someone photographing a screen. Share codes only with people you
              trust.
            </Text>
          </View>

          <Text style={styles.heading}>Legal</Text>
          <View style={styles.group}>
            <View style={styles.divided}>
              <Row
                icon={<Lock size={20} color={colors.textMuted} />}
                label="Privacy Policy"
                onPress={() => router.push('/legal/privacy')}
              />
            </View>
            <View style={styles.divided}>
              <Row
                icon={<Scale size={20} color={colors.textMuted} />}
                label="Terms of Service"
                onPress={() => router.push('/legal/terms')}
              />
            </View>
            <Row
              icon={<ShieldCheck size={20} color={colors.textMuted} />}
              label="Child Safety"
              onPress={() => router.push('/legal/child-safety')}
            />
          </View>

          <Text style={styles.version}>
            Version {Constants.expoConfig?.version}
          </Text>
        </View>
      </ScrollView>
    </SafeAreaView>
  );
}

function Row({
  icon,
  label,
  danger,
  onPress,
}: {
  icon: ReactNode;
  label: string;
  danger?: boolean;
  onPress: () => void;
}) {
  return (
    <Pressable style={styles.row} onPress={onPress} accessibilityRole="button">
      {icon}
      <Text style={[styles.label, styles.flex, danger && styles.danger]}>
        {label}
      </Text>
      {!danger && <ChevronRight size={18} color={colors.textFaint} />}
    </Pressable>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: colors.bg },
  scroll: { flexGrow: 1, alignItems: 'center', padding: 18, paddingBottom: 40 },
  content: { width: '100%', maxWidth: 560 },
  flex: { flex: 1 },
  heading: {
    color: colors.textMuted,
    fontSize: 14,
    fontWeight: '600',
    marginBottom: 8,
    marginLeft: 4,
  },
  group: {
    backgroundColor: colors.surface,
    borderRadius: 18,
    marginBottom: 26,
  },
  row: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 14,
    minHeight: 56,
    paddingHorizontal: 16,
    paddingVertical: 12,
  },
  divided: { borderBottomWidth: 1, borderBottomColor: colors.border },
  label: { color: colors.text, fontSize: 16, fontWeight: '500' },
  hint: { color: colors.textMuted, fontSize: 14, lineHeight: 20, marginTop: 3 },
  danger: { color: colors.danger },
  confirm: { padding: 16 },
  buttons: { flexDirection: 'row', gap: 10, marginTop: 16 },
  button: {
    flex: 1,
    height: 46,
    alignItems: 'center',
    justifyContent: 'center',
    borderRadius: 14,
    backgroundColor: colors.surfaceRaised,
  },
  dangerButton: { backgroundColor: 'rgba(255, 123, 114, 0.16)' },
  about: { padding: 16, gap: 10 },
  aboutText: { color: colors.textMuted, fontSize: 15, lineHeight: 22 },
  version: { color: colors.textFaint, fontSize: 13, textAlign: 'center' },
});
