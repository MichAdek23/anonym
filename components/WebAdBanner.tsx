import { useEffect, useRef } from 'react';
import { View, StyleSheet, Platform, useWindowDimensions } from 'react-native';

const AD_CLIENT = 'ca-pub-9427942116395472';
const AD_SLOT = '4509003175';
const AD_LAYOUT_KEY = '-fb+5w+4e-db+86';

interface WebAdBannerProps {
  variant: 'sidebar' | 'inline';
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

      const ins = document.createElement('ins');
      ins.className = 'adsbygoogle';
      ins.style.display = 'block';
      ins.setAttribute('data-ad-format', 'fluid');
      ins.setAttribute('data-ad-layout-key', AD_LAYOUT_KEY);
      ins.setAttribute('data-ad-client', AD_CLIENT);
      ins.setAttribute('data-ad-slot', AD_SLOT);

      domNode.appendChild(ins);

      try {
        ((window as any).adsbygoogle = (window as any).adsbygoogle || []).push({});
        adInitialized.current = true;
      } catch {
        // AdSense not ready
      }
    }, 300);

    return () => clearTimeout(timer);
  }, [variant]);

  if (Platform.OS !== 'web') return null;

  return (
    <View
      ref={containerRef}
      style={variant === 'sidebar' ? styles.sidebar : styles.inline}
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
});
