import AsyncStorage from '@react-native-async-storage/async-storage';
import { Message, ChatRoom } from '@/types/database';
import { parseUTCDate } from './dateUtils';

const STORAGE_KEYS = {
  MESSAGES: 'messages',
  ROOMS: 'rooms',
  PENDING_MESSAGES: 'pending_messages',
};

export class LocalStorageService {
  static async getMessages(roomId: string): Promise<Message[]> {
    try {
      const key = `${STORAGE_KEYS.MESSAGES}:${roomId}`;
      const data = await AsyncStorage.getItem(key);
      if (!data) return [];

      const messages: Message[] = JSON.parse(data);
      const now = new Date();

      const validMessages = messages.filter((msg) => {
        if (!msg.expires_at) return true;
        return parseUTCDate(msg.expires_at) > now;
      });

      if (validMessages.length !== messages.length) {
        await this.saveMessages(roomId, validMessages);
      }

      return validMessages;
    } catch (error) {
      console.error('Error getting messages from local storage:', error);
      return [];
    }
  }

  static async saveMessages(roomId: string, messages: Message[]): Promise<void> {
    try {
      const key = `${STORAGE_KEYS.MESSAGES}:${roomId}`;
      await AsyncStorage.setItem(key, JSON.stringify(messages));
    } catch (error) {
      console.error('Error saving messages to local storage:', error);
    }
  }

  static async addMessage(roomId: string, message: Message): Promise<void> {
    try {
      const messages = await this.getMessages(roomId);
      messages.push(message);
      await this.saveMessages(roomId, messages);
    } catch (error) {
      console.error('Error adding message to local storage:', error);
    }
  }

  static async getRoom(roomId: string): Promise<ChatRoom | null> {
    try {
      const key = `${STORAGE_KEYS.ROOMS}:${roomId}`;
      const data = await AsyncStorage.getItem(key);
      return data ? JSON.parse(data) : null;
    } catch (error) {
      console.error('Error getting room from local storage:', error);
      return null;
    }
  }

  static async saveRoom(room: ChatRoom): Promise<void> {
    try {
      const key = `${STORAGE_KEYS.ROOMS}:${room.id}`;
      await AsyncStorage.setItem(key, JSON.stringify(room));
    } catch (error) {
      console.error('Error saving room to local storage:', error);
    }
  }

  static async getPendingMessages(): Promise<Message[]> {
    try {
      const data = await AsyncStorage.getItem(STORAGE_KEYS.PENDING_MESSAGES);
      return data ? JSON.parse(data) : [];
    } catch (error) {
      console.error('Error getting pending messages:', error);
      return [];
    }
  }

  static async addPendingMessage(message: Message): Promise<void> {
    try {
      const pending = await this.getPendingMessages();
      pending.push(message);
      await AsyncStorage.setItem(STORAGE_KEYS.PENDING_MESSAGES, JSON.stringify(pending));
    } catch (error) {
      console.error('Error adding pending message:', error);
    }
  }

  static async removePendingMessage(messageId: string): Promise<void> {
    try {
      const pending = await this.getPendingMessages();
      const filtered = pending.filter((msg) => msg.id !== messageId);
      await AsyncStorage.setItem(STORAGE_KEYS.PENDING_MESSAGES, JSON.stringify(filtered));
    } catch (error) {
      console.error('Error removing pending message:', error);
    }
  }

  static async clearExpiredMessages(): Promise<void> {
    try {
      const keys = await AsyncStorage.getAllKeys();
      const messageKeys = keys.filter((key) => key.startsWith(STORAGE_KEYS.MESSAGES));

      const now = new Date();

      for (const key of messageKeys) {
        const data = await AsyncStorage.getItem(key);
        if (!data) continue;

        const messages: Message[] = JSON.parse(data);
        const validMessages = messages.filter((msg) => {
          if (!msg.expires_at) return true;
          return parseUTCDate(msg.expires_at) > now;
        });

        if (validMessages.length === 0) {
          await AsyncStorage.removeItem(key);
        } else if (validMessages.length !== messages.length) {
          await AsyncStorage.setItem(key, JSON.stringify(validMessages));
        }
      }
    } catch (error) {
      console.error('Error clearing expired messages:', error);
    }
  }
}
