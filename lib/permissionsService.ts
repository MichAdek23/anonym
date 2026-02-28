import { Platform } from 'react-native';
import * as ImagePicker from 'expo-image-picker';
import * as MediaLibrary from 'expo-media-library';

let mediaLibraryAvailable = Platform.OS !== 'web';

export const PermissionsService = {
  isMediaLibraryAvailable: () => mediaLibraryAvailable,

  requestAllPermissions: async () => {
    if (Platform.OS === 'web') {
      mediaLibraryAvailable = false;
      return;
    }

    try {
      const result = await MediaLibrary.getPermissionsAsync(false, ['photo', 'video']);
      if (!result.granted) {
        const request = await MediaLibrary.requestPermissionsAsync(false, ['photo', 'video']);
        if (!request.granted) {
          mediaLibraryAvailable = false;
        }
      }
    } catch {
      mediaLibraryAvailable = false;
    }

    try {
      await ImagePicker.requestMediaLibraryPermissionsAsync();
    } catch {
      // ImagePicker permissions are best-effort
    }

    try {
      await ImagePicker.requestCameraPermissionsAsync();
    } catch {
      // Camera permissions are best-effort
    }
  },
};
