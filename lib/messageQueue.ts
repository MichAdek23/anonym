import { Message } from '@/types/database';
import { LocalStorageService } from './localStorageService';
import { OfflineService } from './offlineService';
import { supabase } from './supabase';
import * as Crypto from 'expo-crypto';
import { getRoomKey, encryptMessage } from './encryption';

export class MessageQueue {
  private static syncInProgress = false;

  static async queueMessage(
    roomId: string,
    content: string | null,
    mediaUrl: string | null,
    mediaType: 'image' | 'video' | null,
    expiresAt: Date,
    replyToId: string | null = null
  ): Promise<Message> {
    const tempId = Crypto.randomUUID();
    const sessionId = await import('./sessionManager').then((m) =>
      m.SessionManager.getSessionId()
    );

    const message: Message = {
      id: tempId,
      room_id: roomId,
      content,
      media_url: mediaUrl,
      media_type: mediaType,
      session_id: sessionId,
      expires_at: expiresAt.toISOString(),
      created_at: new Date().toISOString(),
      reply_to_id: replyToId,
      pending: true,
    } as Message;

    await LocalStorageService.addMessage(roomId, message);
    await LocalStorageService.addPendingMessage(message);

    if (OfflineService.getIsOnline()) {
      this.syncPendingMessages();
    }

    return message;
  }

  static async updatePendingMessageMedia(
    messageId: string,
    roomId: string,
    mediaUrl: string
  ): Promise<void> {
    const pending = await LocalStorageService.getPendingMessages();
    const message = pending.find((m) => m.id === messageId);

    if (message) {
      message.media_url = mediaUrl;
      await LocalStorageService.addPendingMessage(message);

      const localMessages = await LocalStorageService.getMessages(roomId);
      const updatedMessages = localMessages.map((m) =>
        m.id === messageId ? { ...m, media_url: mediaUrl } : m
      );
      await LocalStorageService.saveMessages(roomId, updatedMessages);

      if (OfflineService.getIsOnline()) {
        this.syncPendingMessages();
      }
    }
  }

  static async syncPendingMessages() {
    if (this.syncInProgress || !OfflineService.getIsOnline()) {
      return;
    }

    this.syncInProgress = true;

    try {
      const pending = await LocalStorageService.getPendingMessages();

      for (const message of pending) {
        try {
          let replyToId = message.reply_to_id;
          if (replyToId) {
            const { data: replyExists } = await supabase
              .from('messages')
              .select('id')
              .eq('id', replyToId)
              .maybeSingle();
            if (!replyExists) {
              replyToId = null;
            }
          }

          let contentToStore = message.content;
          const roomKey = await getRoomKey(message.room_id);
          if (roomKey && contentToStore) {
            contentToStore = await encryptMessage(contentToStore, roomKey);
          }

          const { data, error } = await supabase
            .from('messages')
            .insert({
              room_id: message.room_id,
              content: contentToStore,
              media_url: message.media_url,
              media_type: message.media_type,
              session_id: message.session_id,
              expires_at: message.expires_at,
              reply_to_id: replyToId,
            } as any)
            .select()
            .maybeSingle();

          if (!error && data) {
            await LocalStorageService.removePendingMessage(message.id);

            const localMessages = await LocalStorageService.getMessages(message.room_id);
            const updatedMessages = localMessages.map((msg) =>
              msg.id === message.id ? { ...(data as Message), pending: false } : msg
            );
            await LocalStorageService.saveMessages(message.room_id, updatedMessages);
          }
        } catch (error) {
          console.error('Error syncing message:', error);
        }
      }
    } finally {
      this.syncInProgress = false;
    }
  }
}

OfflineService.subscribe((online) => {
  if (online) {
    MessageQueue.syncPendingMessages();
  }
});
