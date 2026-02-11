import { View, Image, StyleSheet } from 'react-native';

interface ScreenshotWrapperProps {
  children: React.ReactNode;
}

export function ScreenshotWrapper({ children }: ScreenshotWrapperProps) {
  return (
    <View style={styles.container}>
      <View style={styles.contentWrapper}>{children}</View>
      <View style={styles.watermarkContainer}>
        <Image
          source={require('@/assets/o.png')}
          style={styles.watermark}
          resizeMode="contain"
        />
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
  watermarkContainer: {
    alignItems: 'center',
    justifyContent: 'center',
    marginTop: 20,
    paddingVertical: 16,
  },
  watermark: {
    width: 120,
    height: 120,
    opacity: 0.3,
  },
});
