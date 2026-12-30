import { RefObject } from 'react';
import { View } from 'react-native';
import html2canvas from 'html2canvas';

/** Turns a view into a picture and downloads it. */
export async function shareView(ref: RefObject<View | null>): Promise<void> {
  const canvas = await html2canvas(ref.current as unknown as HTMLElement, {
    scale: 2,
    logging: false,
  });
  const blob = await new Promise<Blob | null>((resolve) =>
    canvas.toBlob(resolve, 'image/png'),
  );
  if (!blob) throw new Error('The picture came out empty');
  const url = URL.createObjectURL(blob);
  const link = document.createElement('a');
  link.href = url;
  link.download = 'manonym-chat.png';
  link.click();
  setTimeout(() => URL.revokeObjectURL(url), 10_000);
}
