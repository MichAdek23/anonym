import { Image, ImageStyle, StyleProp } from 'react-native';
import { Media } from '@/types/chat';
import { useMedia } from '@/hooks/useMedia';

export function MediaThumb({
  media,
  style,
}: {
  media: Media;
  style: StyleProp<ImageStyle>;
}) {
  const { uri } = useMedia(media);
  return <Image source={uri ? { uri } : undefined} style={style} />;
}
