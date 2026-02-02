import { Platform } from 'react-native';

export const ScreenCaptureModule = {
  preventScreenCapture: () => {
    if (Platform.OS === 'web') {
      console.log(
        'Screenshot prevention is not fully supported on web platform. ' +
        'For native apps, this would use FLAG_SECURE on Android and similar APIs on iOS.'
      );

      if (typeof document !== 'undefined') {
        document.addEventListener('keyup', (e) => {
          if (
            e.key === 'PrintScreen' ||
            (e.ctrlKey && e.shiftKey && e.key === 'S')
          ) {
            console.warn('Screenshot attempt detected');
          }
        });
      }
    }
  },
};
