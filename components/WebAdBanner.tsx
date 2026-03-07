import { useEffect, useRef } from 'react';
import { View, Text, StyleSheet, Platform, useWindowDimensions } from 'react-native';

const MONETAG_ZONE = '10695968';

interface WebAdBannerProps {
  variant: 'sidebar' | 'inline' | 'message';
  adSlot?: string;
}

export function WebAdBanner({ variant }: WebAdBannerProps) {
  const containerRef = useRef<View>(null);
  const adInitialized = useRef(false);

  useEffect(() => {
    if (Platform.OS !== 'web' || adInitialized.current) return;

    const timer = setTimeout(() => {
      const node = containerRef.current as any;
      if (!node) return;

      const domNode = node instanceof HTMLElement ? node : node;
      if (!domNode || !(domNode instanceof HTMLElement)) return;

      domNode.innerHTML = '';

      const script = document.createElement('script');
      script.src = `https://5gvci.com/act/files/tag.min.js?z=${MONETAG_ZONE}`;
      script.async = true;
      script.dataset.cfasync = 'false';

      domNode.appendChild(script);
      adInitialized.current = true;
    }, 300);

    return () => clearTimeout(timer);
  }, [variant]);

  if (Platform.OS !== 'web') return null;

  const styleMap = {
    sidebar: styles.sidebar,
    inline: styles.inline,
    message: styles.messageAd,
  };

  return (
    <View
      ref={containerRef}
      style={styleMap[variant] || styles.inline}
    />
  );
}

export function AdSidebar({ side }: { side: 'left' | 'right' }) {
  const { width } = useWindowDimensions();

  if (Platform.OS !== 'web' || width < 1200) return null;

  return (
    <View style={[styles.sidebarContainer, side === 'left' ? styles.sidebarLeft : styles.sidebarRight]}>
      <WebAdBanner variant="sidebar" />
    </View>
  );
}

export function InlineAdBanner() {
  const { width } = useWindowDimensions();

  if (Platform.OS !== 'web') return null;

  return (
    <View style={[styles.inlineContainer, width >= 768 && styles.inlineContainerDesktop]}>
      <WebAdBanner variant="inline" />
    </View>
  );
}

export function ChatAdMessage() {
  if (Platform.OS !== 'web') return null;

  return (
    <View style={styles.chatAdWrapper}>
      <View style={styles.chatAdBubble}>
        <View style={styles.chatAdHeader}>
          <View style={styles.chatAdAvatar}>
            <Text style={styles.chatAdAvatarText}>Ad</Text>
          </View>
          <Text style={styles.chatAdLabel}>Sponsored</Text>
        </View>
        <WebAdBanner variant="message" />
      </View>
    </View>
  );
}

export const AD_INSERT_INTERVAL = 10;

const styles = StyleSheet.create({
  sidebar: {
    width: 160,
    minHeight: 600,
    backgroundColor: 'transparent',
  },
  inline: {
    width: '100%',
    minHeight: 90,
    backgroundColor: 'transparent',
  },
  messageAd: {
    width: '100%',
    minHeight: 60,
    backgroundColor: 'transparent',
  },
  sidebarContainer: {
    position: 'absolute' as any,
    top: 100,
    width: 160,
    alignItems: 'center',
  },
  sidebarLeft: {
    left: 16,
  },
  sidebarRight: {
    right: 16,
  },
  inlineContainer: {
    width: '100%',
    paddingHorizontal: 20,
    marginVertical: 24,
  },
  inlineContainerDesktop: {
    maxWidth: 728,
    alignSelf: 'center',
  },
  chatAdWrapper: {
    marginBottom: 12,
    paddingHorizontal: 16,
    alignItems: 'flex-start',
  },
  chatAdBubble: {
    maxWidth: '85%',
    minWidth: 100,
    backgroundColor: '#1a1a1a',
    borderRadius: 12,
    padding: 12,
    alignSelf: 'flex-start',
  },
  chatAdHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    marginBottom: 8,
  },
  chatAdAvatar: {
    width: 20,
    height: 20,
    borderRadius: 10,
    backgroundColor: 'rgba(76, 175, 80, 0.15)',
    alignItems: 'center',
    justifyContent: 'center',
    marginRight: 6,
  },
  chatAdAvatarText: {
    fontSize: 8,
    fontWeight: '700',
    color: '#4CAF50',
    letterSpacing: 0.3,
  },
  chatAdLabel: {
    fontSize: 10,
    color: '#666',
    fontWeight: '600',
    letterSpacing: 0.5,
    textTransform: 'uppercase' as const,
  },
});
