import { Platform } from 'react-native';

export const SITE_URL = 'https://manonym.buzz';
export const PLAY_STORE_URL =
  'https://play.google.com/store/apps/details?id=com.deliva.manonym';

const configured = process.env.EXPO_PUBLIC_API_URL?.replace(/\/+$/, '');

/** The website talks to the server it was loaded from; the apps need a full address. */
export const API_URL = `${configured || (Platform.OS === 'web' ? '' : SITE_URL)}/api`;

const linkBase =
  Platform.OS === 'web' && typeof window !== 'undefined'
    ? window.location.origin
    : SITE_URL;

/**
 * The code sits after `#`, a part of the address browsers never send to any server,
 * so opening an invitation doesn't reveal it to the host.
 */
export const joinUrl = (code: string) => `${linkBase}/join#${code}`;
export const dmUrl = (code: string) => `${linkBase}/dm#${code}`;
