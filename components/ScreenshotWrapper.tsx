import { View, Text, StyleSheet } from 'react-native';

interface ScreenshotWrapperProps {
  children: React.ReactNode;
}

export function ScreenshotWrapper({ children }: ScreenshotWrapperProps) {
  return (
    <View style={styles.container}>
      <View style={styles.contentWrapper}>{children}</View>
      <View style={styles.brandingContainer}>
        <View style={styles.brandingContent}>
          <View style={styles.textContainer}>
            <Text style={styles.brandingTitle}>anonym</Text>
            <Text style={styles.brandingSubtitle}>Share messages anonymously</Text>
          </View>
          <View style={styles.logoContainer}>
            <Text style={styles.logoText}>A</Text>
          </View>
        </View>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    backgroundColor: '#0a0a0a',
    padding: 40,
  },
  contentWrapper: {
    marginBottom: 20,
  },
  brandingContainer: {
    backgroundColor: 'rgba(26, 26, 26, 0.95)',
    borderRadius: 12,
    padding: 20,
    marginTop: 20,
  },
  brandingContent: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  textContainer: {
    flex: 1,
  },
  brandingTitle: {
    fontSize: 28,
    fontWeight: 'bold',
    color: 'rgba(255, 255, 255, 0.5)',
    marginBottom: 4,
  },
  brandingSubtitle: {
    fontSize: 14,
    color: 'rgba(255, 255, 255, 0.35)',
  },
  logoContainer: {
    width: 70,
    height: 70,
    borderRadius: 35,
    backgroundColor: 'rgba(76, 175, 80, 0.15)',
    justifyContent: 'center',
    alignItems: 'center',
  },
  logoText: {
    fontSize: 36,
    fontWeight: 'bold',
    color: 'rgba(255, 255, 255, 0.25)',
  },
});
