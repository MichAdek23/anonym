import { useEffect, useRef } from 'react';
import { View, StyleSheet, Platform, useWindowDimensions } from 'react-native';

export const AD_PUBLISHER_ID = 'ca-pub-9427942116395472';

type AdVariant = 'sidebar' | 'banner';

interface WebAdBannerProps {
  variant: AdVariant;
  adSlot: string;
}

export function WebAdBanner({ variant, adSlot }: WebAdBannerProps) {
  const containerRef = useRef<View>(null);
  const adInitialized = useRef(false);
  const { width } = useWindowDimensions();

  useEffect(() => {
    if (Platform.OS !== 'web' || adInitialized.current) return;

    const node = (containerRef.current as any)?._nativeTag
      ?? (containerRef.current as any);

    if (!node) return;

    const domNode =
      node instanceof HTMLElement
        ? node
        : document.querySelector(`[data-ad-slot="${adSlot}"]`);

    if (!domNode) return;

    domNode.innerHTML = '';

    const ins = document.createElement('ins');
    ins.className = 'adsbygoogle';
    ins.style.display = 'block';
    ins.setAttribute('data-ad-client', AD_PUBLISHER_ID);
    ins.setAttribute('data-ad-slot', adSlot);

    if (variant === 'sidebar') {
      ins.setAttribute('data-ad-format', 'vertical');
      ins.style.width = '160px';
      ins.style.minHeight = '600px';
    } else {
      ins.setAttribute('data-ad-format', 'horizontal');
      ins.setAttribute('data-full-width-responsive', 'true');
      ins.style.width = '100%';
      ins.style.minHeight = '50px';
      ins.style.maxHeight = '100px';
    }

    domNode.appendChild(ins);

    try {
      const w = window as any;
      (w.adsbygoogle = w.adsbygoogle || []).push({});
      adInitialized.current = true;
    } catch {
      // AdSense not loaded yet
    }
  }, [adSlot, variant]);

  if (Platform.OS !== 'web') return null;

  if (variant === 'banner' && width >= 768) return null;

  return (
    <View
      ref={containerRef}
      data-ad-slot={adSlot}
      style={variant === 'sidebar' ? styles.sidebar : styles.banner}
    />
  );
}

export function AdSidebar({ side, adSlot }: { side: 'left' | 'right'; adSlot: string }) {
  const { width } = useWindowDimensions();

  if (Platform.OS !== 'web' || width < 1100) return null;

  return (
    <View style={[styles.sidebarContainer, side === 'left' ? styles.sidebarLeft : styles.sidebarRight]}>
      <WebAdBanner variant="sidebar" adSlot={adSlot} />
    </View>
  );
}

const styles = StyleSheet.create({
  sidebar: {
    width: 160,
    minHeight: 600,
    backgroundColor: 'transparent',
  },
  banner: {
    width: '100%',
    minHeight: 50,
    maxHeight: 100,
    backgroundColor: 'transparent',
    alignSelf: 'center',
    marginVertical: 16,
  },
  sidebarContainer: {
    position: 'absolute' as any,
    top: 80,
    width: 160,
    alignItems: 'center',
  },
  sidebarLeft: {
    left: 16,
  },
  sidebarRight: {
    right: 16,
  },
});
