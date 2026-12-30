import { Platform, ViewStyle } from 'react-native';

/** In browsers expo-av leaves the video at its own size in the corner of its box. */
export const videoStyle =
  Platform.OS === 'web'
    ? ({
        position: 'relative',
        width: '100%',
        height: '100%',
        objectFit: 'contain',
      } as unknown as ViewStyle)
    : undefined;
