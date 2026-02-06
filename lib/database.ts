import { supabase } from './supabase';
import { SessionManager } from './sessionManager';
import { ChatRoom, Message } from '@/types/database';
import { LocalStorageService } from './localStorageService';
import { MessageQueue } from './messageQueue';
import { MediaCacheService } from './mediaCacheService';
import { OfflineService } from './offlineService';

export class DatabaseService {
  private static syncingRooms = new Set<string>();

  static async createChatRoom(
    messageExpirationHours: number = 24
  ): Promise<ChatRoom | null> {
    const sessionId = await SessionManager.getSessionId();
    const roomCode = await this.generateUniqueRoomCode();

    const expiresAt = new Date();
    expiresAt.setHours(expiresAt.getHours() + messageExpirationHours);

    const { data, error } = await supabase
      .from('chat_rooms')
      .insert({
        room_code: roomCode,
        message_expiration_hours: messageExpirationHours,
        creator_session_id: sessionId,
        expires_at: expiresAt.toISOString(),
      } as any)
      .select()
      .maybeSingle();

    if (error) {
      console.error('Error creating chat room:', error);
      return null;
    }

    return data;
  }

  static async getChatRoomByCode(roomCode: string): Promise<ChatRoom | null> {
    const { data, error } = await supabase
      .from('chat_rooms')
      .select('*')
      .eq('room_code', roomCode.toUpperCase())
      .maybeSingle();

    if (error) {
      console.error('Error fetching chat room:', error);
      return null;
    }

    if (data) {
      await LocalStorageService.saveRoom(data);
    }

    return data;
  }

  static async sendMessage(
    roomId: string,
    content: string | null,
    mediaUrl: string | null = null,
    mediaType: 'image' | 'video' | null = null,
    replyToId: string | null = null
  ): Promise<Message | null> {
    console.log('Sending message:', { roomId, content, mediaUrl, mediaType });

    let room = await LocalStorageService.getRoom(roomId);

    if (!room) {
      const { data } = await supabase
        .from('chat_rooms')
        .select('*')
        .eq('id', roomId)
        .maybeSingle() as any;

      room = data;
      if (room) {
        await LocalStorageService.saveRoom(room);
      }
    }

    if (!room) {
      console.error('Room not found:', roomId);
      return null;
    }

    let roomExpiresAt: Date;
    if (room.expires_at) {
      roomExpiresAt = new Date(room.expires_at);
    } else {
      roomExpiresAt = new Date();
      roomExpiresAt.setHours(roomExpiresAt.getHours() + room.message_expiration_hours);
    }

    if (mediaUrl && mediaType) {
      await MediaCacheService.cacheMedia(mediaUrl, mediaType, roomExpiresAt);
    }

    const message = await MessageQueue.queueMessage(
      roomId,
      content,
      mediaUrl,
      mediaType,
      roomExpiresAt,
      replyToId
    );

    console.log('Message queued:', message);
    return message;
  }

  static async getMessages(roomId: string, limit: number = 50): Promise<Message[]> {
    console.log('Fetching messages for room:', roomId);

    const localMessages = await LocalStorageService.getMessages(roomId);
    console.log('Local messages:', localMessages.length);

    this.populateReplyTo(localMessages);

    if (OfflineService.getIsOnline() && !this.syncingRooms.has(roomId)) {
      this.syncMessagesInBackground(roomId, limit);
    }

    return localMessages;
  }

  private static populateReplyTo(messages: Message[]) {
    const messageMap = new Map<string, Message>();
    for (const msg of messages) {
      messageMap.set(msg.id, msg);
    }
    for (const msg of messages) {
      if (msg.reply_to_id && !msg.reply_to) {
        const parent = messageMap.get(msg.reply_to_id);
        if (parent) {
          msg.reply_to = { id: parent.id, content: parent.content, media_url: parent.media_url, media_type: parent.media_type } as Message;
        }
      }
    }
  }

  private static async syncMessagesInBackground(roomId: string, limit: number) {
    if (this.syncingRooms.has(roomId)) {
      console.log('Sync already in progress for room:', roomId);
      return;
    }

    this.syncingRooms.add(roomId);

    try {
      const { data, error } = await supabase
        .from('messages')
        .select('*, reply_to:messages!reply_to_id(id, content, media_url, media_type)')
        .eq('room_id', roomId)
        .order('created_at', { ascending: false })
        .limit(limit);

      if (!error && data) {
        console.log('Background sync fetched:', data.length, 'messages');

        const messagesWithCache = await Promise.all(
          (data as Message[]).map(async (msg) => {
            if (msg.media_url && msg.media_type) {
              const cachedUrl = await MediaCacheService.getMediaUrl(msg.media_url);
              return { ...msg, media_url: cachedUrl };
            }
            return msg;
          })
        );

        await LocalStorageService.saveMessages(roomId, messagesWithCache);
      }
    } catch (error) {
      console.error('Error syncing messages in background:', error);
    } finally {
      this.syncingRooms.delete(roomId);
    }
  }

  static subscribeToMessages(
    roomId: string,
    onMessage: (message: Message) => void
  ) {
    console.log('Setting up realtime subscription for room:', roomId);

    const channel = supabase
      .channel(`room:${roomId}`)
      .on(
        'postgres_changes',
        {
          event: 'INSERT',
          schema: 'public',
          table: 'messages',
          filter: `room_id=eq.${roomId}`,
        },
        async (payload) => {
          console.log('Realtime message received:', payload);
          const message = payload.new as Message;

          if (message.reply_to_id) {
            const { data: parentMsg } = await supabase
              .from('messages')
              .select('id, content, media_url, media_type')
              .eq('id', message.reply_to_id)
              .maybeSingle();
            if (parentMsg) {
              message.reply_to = parentMsg as Message;
            }
          }

          const existingMessages = await LocalStorageService.getMessages(roomId);
          const messageExists = existingMessages.some((m) => m.id === message.id);

          if (messageExists) {
            console.log('Message already exists locally, updating pending status');
            const updatedMessages = existingMessages.map((m) =>
              m.id === message.id ? { ...message, pending: false } : m
            );
            await LocalStorageService.saveMessages(roomId, updatedMessages);
            onMessage({ ...message, pending: false });
            return;
          }

          if (message.media_url && message.media_type) {
            const expiresAt = new Date(message.expires_at);
            await MediaCacheService.cacheMedia(
              message.media_url,
              message.media_type,
              expiresAt
            );
          }

          await LocalStorageService.addMessage(roomId, message);
          onMessage(message);
        }
      )
      .subscribe((status) => {
        console.log('Subscription status:', status);
      });

    return channel;
  }

  private static async generateUniqueRoomCode(): Promise<string> {
    const { data } = await supabase.rpc('generate_room_code');
    return data || this.generateRandomCode();
  }

  private static generateRandomCode(): string {
    const characters = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789';
    let result = '';
    for (let i = 0; i < 6; i++) {
      result += characters.charAt(Math.floor(Math.random() * characters.length));
    }
    return result;
  }

  static async addReaction(messageId: string, emoji: string): Promise<void> {
    const sessionId = await SessionManager.getSessionId();

    const { error } = await supabase
      .from('message_reactions')
      .insert({
        message_id: messageId,
        session_id: sessionId,
        emoji,
      } as any);

    if (error) {
      console.error('Error adding reaction:', error);
    }
  }

  static async removeReaction(messageId: string, emoji: string): Promise<void> {
    const sessionId = await SessionManager.getSessionId();

    const { error } = await supabase
      .from('message_reactions')
      .delete()
      .eq('message_id', messageId)
      .eq('session_id', sessionId)
      .eq('emoji', emoji);

    if (error) {
      console.error('Error removing reaction:', error);
    }
  }

  static async getReactions(messageId: string) {
    const { data, error } = await supabase
      .from('message_reactions')
      .select('*')
      .eq('message_id', messageId);

    if (error) {
      console.error('Error fetching reactions:', error);
      return [];
    }

    return data || [];
  }
}
