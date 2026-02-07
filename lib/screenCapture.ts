import { Platform } from 'react-native';

let ScreenCapture: typeof import('expo-screen-capture') | null = null;
if (Platform.OS !== 'web') {
  try {
    ScreenCapture = require('expo-screen-capture');
  } catch {}
}

function isScreenshotCombo(e: KeyboardEvent): boolean {
  if (e.key === 'PrintScreen') return true;
  if (e.metaKey && e.shiftKey && ['3', '4', '5', 's', 'S'].includes(e.key)) return true;
  if (e.ctrlKey && e.shiftKey && ['s', 'S', 'i', 'I'].includes(e.key)) return true;
  if (e.key === 'F12') return true;
  return false;
}

function blockScreenshotKeys(e: KeyboardEvent) {
  if (isScreenshotCombo(e)) {
    e.preventDefault();
    e.stopPropagation();
  }
}

function blockContextMenu(e: Event) {
  e.preventDefault();
}

function handleVisibilityChange() {
  if (typeof document === 'undefined') return;
  const overlay = document.getElementById('sc-overlay');
  if (!overlay) return;

  if (document.visibilityState === 'hidden') {
    overlay.style.display = 'block';
  } else {
    overlay.style.display = 'none';
  }
}

function createOverlay() {
  if (typeof document === 'undefined') return;
  if (document.getElementById('sc-overlay')) return;

  const overlay = document.createElement('div');
  overlay.id = 'sc-overlay';
  overlay.style.cssText = `
    position: fixed;
    top: 0;
    left: 0;
    width: 100vw;
    height: 100vh;
    background: #0a0a0a;
    z-index: 999999;
    display: none;
    pointer-events: none;
  `;
  document.body.appendChild(overlay);
}

function applyProtectionStyles() {
  if (typeof document === 'undefined') return;

  const styleId = 'sc-protection-styles';
  if (document.getElementById(styleId)) return;

  const style = document.createElement('style');
  style.id = styleId;
  style.textContent = `
    body {
      -webkit-user-select: none;
      -moz-user-select: none;
      -ms-user-select: none;
      user-select: none;
    }
    input, textarea {
      -webkit-user-select: text;
      -moz-user-select: text;
      -ms-user-select: text;
      user-select: text;
    }
  `;
  document.head.appendChild(style);
}

let webCleanupFn: (() => void) | null = null;

function preventWeb() {
  if (typeof document === 'undefined') return;
  if (webCleanupFn) return;

  applyProtectionStyles();
  createOverlay();

  document.addEventListener('keydown', blockScreenshotKeys, true);
  document.addEventListener('keyup', blockScreenshotKeys, true);
  document.addEventListener('contextmenu', blockContextMenu, true);
  document.addEventListener('visibilitychange', handleVisibilityChange);

  webCleanupFn = () => {
    document.removeEventListener('keydown', blockScreenshotKeys, true);
    document.removeEventListener('keyup', blockScreenshotKeys, true);
    document.removeEventListener('contextmenu', blockContextMenu, true);
    document.removeEventListener('visibilitychange', handleVisibilityChange);

    const overlay = document.getElementById('sc-overlay');
    if (overlay) overlay.remove();

    const style = document.getElementById('sc-protection-styles');
    if (style) style.remove();
  };
}

async function preventNative() {
  try {
    await ScreenCapture?.preventScreenCaptureAsync();
  } catch {}
}

export const ScreenCaptureModule = {
  preventScreenCapture: async () => {
    if (Platform.OS === 'web') {
      preventWeb();
    } else {
      await preventNative();
    }
  },

  allowScreenCapture: async () => {
    if (Platform.OS === 'web') {
      if (webCleanupFn) {
        webCleanupFn();
        webCleanupFn = null;
      }
    } else {
      try {
        await ScreenCapture?.allowScreenCaptureAsync();
      } catch {}
    }
  },

  addScreenshotListener: (callback: () => void) => {
    if (Platform.OS === 'web' || !ScreenCapture) return { remove: () => {} };
    return ScreenCapture.addScreenshotListener(callback);
  },
};
