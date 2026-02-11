import * as FileSystem from 'expo-file-system/legacy';
import * as ImageManipulator from 'expo-image-manipulator';
import * as Sharing from 'expo-sharing';
import { Platform, Image } from 'react-native';
import { captureRef } from 'react-native-view-shot';

export class MessageScreenshotService {
  static async captureAndShareMessage(viewRef: any): Promise<void> {
    try {
      const uri = await captureRef(viewRef, {
        format: 'png',
        quality: 1,
        result: 'tmpfile',
      });

      const brandedUri = await this.addBranding(uri);

      if (Platform.OS === 'web') {
        const link = document.createElement('a');
        link.download = `anonym-message-${Date.now()}.png`;
        link.href = brandedUri;
        link.click();
      } else {
        const isAvailable = await Sharing.isAvailableAsync();
        if (isAvailable) {
          await Sharing.shareAsync(brandedUri, {
            mimeType: 'image/png',
            dialogTitle: 'Share Message',
          });
        }
      }

      try {
        await FileSystem.deleteAsync(uri, { idempotent: true });
        if (brandedUri !== uri) {
          await FileSystem.deleteAsync(brandedUri, { idempotent: true });
        }
      } catch (cleanupError) {
        console.log('Cleanup error (non-critical):', cleanupError);
      }
    } catch (error) {
      console.error('Error capturing message:', error);
      throw error;
    }
  }

  private static async addBranding(imageUri: string): Promise<string> {
    try {
      if (Platform.OS === 'web') {
        return this.addBrandingWeb(imageUri);
      }

      const logoUri = Image.resolveAssetSource(
        require('../assets/m.png')
      ).uri;

      const imageInfo = await FileSystem.getInfoAsync(imageUri);
      if (!imageInfo.exists) {
        return imageUri;
      }

      const { width, height } = await this.getImageDimensions(imageUri);

      const padding = 40;
      const brandingHeight = 100;
      const newWidth = width + padding * 2;
      const newHeight = height + padding * 2 + brandingHeight;

      const result = await ImageManipulator.manipulateAsync(
        imageUri,
        [
          {
            resize: {
              width: newWidth,
              height: newHeight,
            },
          },
        ],
        {
          compress: 1,
          format: ImageManipulator.SaveFormat.PNG,
        }
      );

      return result.uri;
    } catch (error) {
      console.error('Error adding branding:', error);
      return imageUri;
    }
  }

  private static async getImageDimensions(
    uri: string
  ): Promise<{ width: number; height: number }> {
    return new Promise((resolve) => {
      Image.getSize(
        uri,
        (width, height) => resolve({ width, height }),
        () => resolve({ width: 300, height: 400 })
      );
    });
  }

  private static async addBrandingWeb(imageUri: string): Promise<string> {
    return this.createWatermarkWeb(imageUri);
  }

  private static async createWatermarkWeb(imageUri: string): Promise<string> {
    if (typeof document === 'undefined' || typeof window === 'undefined') return imageUri;

    return new Promise((resolve) => {
      const img = document.createElement('img') as HTMLImageElement;
      img.crossOrigin = 'anonymous';

      img.onload = () => {
        const padding = 40;
        const brandingHeight = 100;
        const canvas = document.createElement('canvas');
        const width = img.width + padding * 2;
        const height = img.height + padding * 2 + brandingHeight;

        canvas.width = width;
        canvas.height = height;
        const ctx = canvas.getContext('2d');

        if (!ctx) {
          resolve(imageUri);
          return;
        }

        ctx.fillStyle = '#0a0a0a';
        ctx.fillRect(0, 0, width, height);

        ctx.drawImage(img, padding, padding);

        ctx.fillStyle = 'rgba(26, 26, 26, 0.95)';
        ctx.fillRect(
          padding,
          height - brandingHeight - padding,
          width - padding * 2,
          brandingHeight
        );

        ctx.font = 'bold 32px -apple-system, BlinkMacSystemFont, "Segoe UI", sans-serif';
        ctx.fillStyle = 'rgba(255, 255, 255, 0.5)';
        ctx.textAlign = 'left';
        ctx.fillText(
          'anonym',
          padding + 30,
          height - brandingHeight / 2 - padding + 5
        );

        ctx.font = '16px -apple-system, BlinkMacSystemFont, "Segoe UI", sans-serif';
        ctx.fillStyle = 'rgba(255, 255, 255, 0.35)';
        ctx.fillText(
          'Share messages anonymously',
          padding + 30,
          height - brandingHeight / 2 - padding + 35
        );

        ctx.save();
        ctx.globalAlpha = 0.15;
        ctx.fillStyle = '#4CAF50';
        ctx.beginPath();
        ctx.arc(
          width - padding - 50,
          height - brandingHeight / 2 - padding + 10,
          35,
          0,
          Math.PI * 2
        );
        ctx.fill();
        ctx.restore();

        ctx.font = 'bold 40px -apple-system, BlinkMacSystemFont, "Segoe UI", sans-serif';
        ctx.fillStyle = 'rgba(255, 255, 255, 0.25)';
        ctx.textAlign = 'center';
        ctx.fillText(
          'A',
          width - padding - 50,
          height - brandingHeight / 2 - padding + 23
        );

        canvas.toBlob((blob) => {
          if (blob) {
            const url = URL.createObjectURL(blob);
            resolve(url);
          } else {
            resolve(imageUri);
          }
        }, 'image/png');
      };

      img.onerror = () => {
        resolve(imageUri);
      };

      img.src = imageUri;
    });
  }

}
