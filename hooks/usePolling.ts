import { useCallback, useRef } from 'react';
import { AppState } from 'react-native';
import { useFocusEffect } from 'expo-router';

/** Runs `load` when the screen gains focus and regularly while it stays in view. */
export function usePolling(load: () => Promise<void>, seconds: number) {
  const latest = useRef(load);
  latest.current = load;

  useFocusEffect(
    useCallback(() => {
      const run = () => {
        if (AppState.currentState === 'background') return;
        latest
          .current()
          .catch((error) => console.warn('Could not refresh:', error?.message));
      };
      run();
      const interval = setInterval(run, seconds * 1000);
      const subscription = AppState.addEventListener('change', (state) => {
        if (state === 'active') run();
      });
      return () => {
        clearInterval(interval);
        subscription.remove();
      };
    }, [seconds]),
  );
}
