import AsyncStorage from '@react-native-async-storage/async-storage';

export async function readJson<T>(key: string, fallback: T): Promise<T> {
  try {
    const text = await AsyncStorage.getItem(key);
    return text ? (JSON.parse(text) as T) : fallback;
  } catch {
    return fallback;
  }
}

export async function writeJson(key: string, value: unknown): Promise<void> {
  try {
    await AsyncStorage.setItem(key, JSON.stringify(value));
  } catch (error) {
    console.warn('Could not save to device storage:', error);
  }
}

const queues = new Map<string, Promise<unknown>>();

/** Read, change and save as one step, so quick changes don't overwrite each other. */
export function updateJson<T>(
  key: string,
  fallback: T,
  change: (value: T) => T,
): Promise<T> {
  const run = async () => {
    const next = change(await readJson(key, fallback));
    await writeJson(key, next);
    return next;
  };
  const result = (queues.get(key) ?? Promise.resolve()).then(run, run);
  queues.set(key, result);
  return result;
}
