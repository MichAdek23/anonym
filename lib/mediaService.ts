import * as ImagePicker from 'expo-image-picker';
import * as ImageManipulator from 'expo-image-manipulator';
import * as FileSystem from 'expo-file-system/legacy';
import { Platform, Alert } from 'react-native';
import { supabase } from './supabase';
import { decode } from 'base64-arraybuffer';

const MAX_IMAGE_WIDTH = 1280;
const MAX_IMAGE_HEIGHT = 1280;
const IMAGE_QUALITY = 0.6;

export class MediaService {
  static async pickImage(): Promise<ImagePicker.ImagePickerAsset | null> {
    const { status } = await ImagePicker.requestMediaLibraryPermissionsAsync();

    if (status !== 'granted') {
      Alert.alert('Permission needed', 'Please allow access to your photo library');
      return null;
    }

    const result = await ImagePicker.launchImageLibraryAsync({
      mediaTypes: ImagePicker.MediaTypeOptions.Images,
      allowsEditing: false,
      quality: 1,
    });

    if (result.canceled) {
      return null;
    }

    return result.assets[0];
  }

  static async pickVideo(): Promise<ImagePicker.ImagePickerAsset | null> {
    const { status } = await ImagePicker.requestMediaLibraryPermissionsAsync();

    if (status !== 'granted') {
      Alert.alert('Permission needed', 'Please allow access to your photo library');
      return null;
    }

    const result = await ImagePicker.launchImageLibraryAsync({
      mediaTypes: ImagePicker.MediaTypeOptions.Videos,
      allowsEditing: false,
      quality: 0.5,
    });

    if (result.canceled) {
      return null;
    }

    return result.assets[0];
  }

  static async takePicture(): Promise<ImagePicker.ImagePickerAsset | null> {
    const { status } = await ImagePicker.requestCameraPermissionsAsync();

    if (status !== 'granted') {
      Alert.alert('Permission needed', 'Please allow camera access');
      return null;
    }

    const result = await ImagePicker.launchCameraAsync({
      allowsEditing: false,
      quality: 1,
    });

    if (result.canceled) {
      return null;
    }

    return result.assets[0];
  }

  static async recordVideo(): Promise<ImagePicker.ImagePickerAsset | null> {
    const { status } = await ImagePicker.requestCameraPermissionsAsync();

    if (status !== 'granted') {
      Alert.alert('Permission needed', 'Please allow camera access');
      return null;
    }

    const result = await ImagePicker.launchCameraAsync({
      mediaTypes: ImagePicker.MediaTypeOptions.Videos,
      allowsEditing: false,
      quality: 0.5,
      videoMaxDuration: 60,
    });

    if (result.canceled) {
      return null;
    }

    return result.assets[0];
  }

  static async compressImage(uri: string): Promise<string> {
    const manipResult = await ImageManipulator.manipulateAsync(
      uri,
      [{ resize: { width: MAX_IMAGE_WIDTH, height: MAX_IMAGE_HEIGHT } }],
      {
        compress: IMAGE_QUALITY,
        format: ImageManipulator.SaveFormat.JPEG,
      }
    );

    return manipResult.uri;
  }

  static getVideoExtension(uri: string): string {
    const lower = uri.toLowerCase();
    if (lower.includes('.mov')) return 'mov';
    if (lower.includes('.webm')) return 'webm';
    return 'mp4';
  }

  static getVideoContentType(ext: string): string {
    if (ext === 'mov') return 'video/quicktime';
    if (ext === 'webm') return 'video/webm';
    return 'video/mp4';
  }

  static async uploadMedia(
    uri: string,
    type: 'image' | 'video'
  ): Promise<string | null> {
    try {
      let uploadUri = uri;

      if (type === 'image') {
        uploadUri = await this.compressImage(uri);
      }

      const fileExt = type === 'image' ? 'jpg' : this.getVideoExtension(uri);
      const contentType = type === 'image' ? 'image/jpeg' : this.getVideoContentType(fileExt);
      const fileName = `${Date.now()}-${Math.random()
        .toString(36)
        .substring(7)}.${fileExt}`;
      const filePath = `${type}s/${fileName}`;

      if (Platform.OS === 'web') {
        const response = await fetch(uploadUri);
        const blob = await response.blob();

        const { data, error } = await supabase.storage
          .from('chat-media')
          .upload(filePath, blob, { contentType });

        if (error) {
          console.error('Upload error:', error);
          return null;
        }

        const {
          data: { publicUrl },
        } = supabase.storage.from('chat-media').getPublicUrl(data.path);

        return publicUrl;
      } else {
        const fileInfo = await FileSystem.getInfoAsync(uploadUri);
        if (!fileInfo.exists) {
          console.error('File does not exist:', uploadUri);
          return null;
        }

        const base64 = await FileSystem.readAsStringAsync(uploadUri, {
          encoding: FileSystem.EncodingType.Base64,
        });

        const arrayBuffer = decode(base64);

        const { data, error } = await supabase.storage
          .from('chat-media')
          .upload(filePath, arrayBuffer, { contentType });

        if (error) {
          console.error('Upload error:', error);
          return null;
        }

        const {
          data: { publicUrl },
        } = supabase.storage.from('chat-media').getPublicUrl(data.path);

        return publicUrl;
      }
    } catch (error) {
      console.error('Media upload error:', error);
      return null;
    }
  }
}
