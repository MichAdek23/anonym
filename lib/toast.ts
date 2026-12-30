import { Alert, Platform } from 'react-native';

type ToastListener = (title: string, message?: string) => void;

let listener: ToastListener | null = null;

export const Toast = {
  show(title: string, message?: string) {
    if (Platform.OS === 'web' && listener) {
      listener(title, message);
    } else {
      Alert.alert(title, message);
    }
  },

  /** Brief, non-blocking confirmation on every platform. */
  quick(title: string, message?: string) {
    if (listener) listener(title, message);
    else Alert.alert(title, message);
  },

  setListener(fn: ToastListener | null) {
    listener = fn;
  },
};
