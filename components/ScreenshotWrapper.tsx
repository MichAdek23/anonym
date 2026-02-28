import { View, Image, StyleSheet } from 'react-native';

interface ScreenshotWrapperProps {
  children: React.ReactNode;
}

export function ScreenshotWrapper({ children }: ScreenshotWrapperProps) {
  return (
    <View style={styles.container}>
      {children}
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
    position: 'relative',
  },
  watermarkContainer: {
    position: 'absolute',
    top: 0,
    left: 0,
    right: 0,
    bottom: 0,
    alignItems: 'center',
    justifyContent: 'center',
    pointerEvents: 'none',
  },
  watermark: {
    width: 150,
    height: 150,
    opacity: 0.08,
  },
});
