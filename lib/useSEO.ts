import { useEffect } from 'react';
import { Platform } from 'react-native';

interface SEOConfig {
  title: string;
  description: string;
  path?: string;
  ogImage?: string;
  ogType?: string;
  keywords?: string;
  noIndex?: boolean;
}

const BASE_URL = 'https://manonym.buzz';
const DEFAULT_OG_IMAGE =
  'https://manonym.buzz/manonym.buzz_open(Nest_Hub_Max).png';

function setMetaTag(property: string, content: string, isProperty = false) {
  const attr = isProperty ? 'property' : 'name';
  let el = document.querySelector(
    `meta[${attr}="${property}"]`,
  ) as HTMLMetaElement | null;
  if (!el) {
    el = document.createElement('meta');
    el.setAttribute(attr, property);
    document.head.appendChild(el);
  }
  el.setAttribute('content', content);
}

function setCanonical(url: string) {
  let el = document.querySelector(
    'link[rel="canonical"]',
  ) as HTMLLinkElement | null;
  if (!el) {
    el = document.createElement('link');
    el.setAttribute('rel', 'canonical');
    document.head.appendChild(el);
  }
  el.setAttribute('href', url);
}

export function useSEO(config: SEOConfig) {
  useEffect(() => {
    if (Platform.OS !== 'web') return;

    const fullTitle = config.title.includes('Manonym')
      ? config.title
      : `${config.title} | Manonym`;
    const fullUrl = config.path ? `${BASE_URL}${config.path}` : BASE_URL;
    const ogImage = config.ogImage || DEFAULT_OG_IMAGE;

    document.title = fullTitle;

    setMetaTag('description', config.description);
    if (config.keywords) {
      setMetaTag('keywords', config.keywords);
    }
    if (config.noIndex) {
      setMetaTag('robots', 'noindex, nofollow');
    } else {
      setMetaTag(
        'robots',
        'index, follow, max-image-preview:large, max-snippet:-1, max-video-preview:-1',
      );
    }
    setCanonical(fullUrl);

    setMetaTag('og:title', fullTitle, true);
    setMetaTag('og:description', config.description, true);
    setMetaTag('og:url', fullUrl, true);
    setMetaTag('og:image', ogImage, true);
    setMetaTag('og:type', config.ogType || 'website', true);

    setMetaTag('twitter:title', fullTitle);
    setMetaTag('twitter:description', config.description);
    setMetaTag('twitter:image', ogImage);
  }, [
    config.title,
    config.description,
    config.path,
    config.ogImage,
    config.ogType,
    config.keywords,
    config.noIndex,
  ]);
}
