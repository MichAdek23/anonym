import { supabase } from './supabase';
import { SessionManager } from './sessionManager';
import { ChatRoom, Message } from '@/types/database';
import { LocalStorageService } from './localStorageService';
import { MessageQueue } from './messageQueue';
import { OfflineService } from './offlineService';
import { RateLimitService } from './rateLimitService';

export class DatabaseService {

  static async createChatRoom(
    messageExpirationHours: number = 24
  ): Promise<{ room: ChatRoom | null; rateLimitError?: string }> {
    const sessionId = await SessionManager.getSessionId();

    const rateLimitCheck = await RateLimitService.checkRateLimit(
      `room_creation_${sessionId}`,
      {
        maxAttempts: 5,
        windowMs: 60 * 60 * 1000,
      }
    );

    if (!rateLimitCheck.allowed) {
      const remainingTime = rateLimitCheck.resetAt
        ? RateLimitService.getRemainingTime(rateLimitCheck.resetAt)
        : '1 hour';
      return {
        room: null,
        rateLimitError: `Too many rooms created. Please wait ${remainingTime} before creating another room.`,
      };
    }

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
      return { room: null };
    }

    return { room: data };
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

    if (!data) {
      return null;
    }

    if (data.expires_at && new Date(data.expires_at) < new Date()) {
      return null;
    }

    await LocalStorageService.saveRoom(data);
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
    if (OfflineService.getIsOnline()) {
      return this.fetchMessagesFromServer(roomId, limit);
    }

    const localMessages = await LocalStorageService.getMessages(roomId);
    this.populateReplyTo(localMessages);
    return localMessages;
  }

  static async fetchMessagesFromServer(roomId: string, limit: number = 50): Promise<Message[]> {
    try {
      const { data, error } = await supabase
        .from('messages')
        .select('*')
        .eq('room_id', roomId)
        .order('created_at', { ascending: false })
        .limit(limit);

      if (error) {
        const localMessages = await LocalStorageService.getMessages(roomId);
        this.populateReplyTo(localMessages);
        return localMessages;
      }

      const messages = (data as Message[]) || [];
      this.populateReplyTo(messages);
      await LocalStorageService.saveMessages(roomId, messages);
      return messages;
    } catch {
      const localMessages = await LocalStorageService.getMessages(roomId);
      this.populateReplyTo(localMessages);
      return localMessages;
    }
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

  static subscribeToMessages(
    roomId: string,
    onMessage: (message: Message) => void
  ) {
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
        (payload) => {
          const message = payload.new as Message;

          if (message.reply_to_id) {
            supabase
              .from('messages')
              .select('id, content, media_url, media_type')
              .eq('id', message.reply_to_id)
              .maybeSingle()
              .then(({ data: parentMsg }) => {
                if (parentMsg) {
                  message.reply_to = parentMsg as Message;
                }
                onMessage({ ...message, pending: false });
              });
          } else {
            onMessage({ ...message, pending: false });
          }

          LocalStorageService.addMessage(roomId, message);
        }
      )
      .subscribe();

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

  static async getAllReactionsForRoom(roomId: string) {
    const { data: messages } = await supabase
      .from('messages')
      .select('id')
      .eq('room_id', roomId);

    if (!messages || messages.length === 0) {
      return {};
    }

    const messageIds = messages.map(m => m.id);

    const { data, error } = await supabase
      .from('message_reactions')
      .select('*')
      .in('message_id', messageIds);

    if (error) {
      console.error('Error fetching reactions:', error);
      return {};
    }

    const reactionsByMessage: Record<string, any[]> = {};
    data?.forEach(reaction => {
      if (!reactionsByMessage[reaction.message_id]) {
        reactionsByMessage[reaction.message_id] = [];
      }
      reactionsByMessage[reaction.message_id].push(reaction);
    });

    return reactionsByMessage;
  }

  static async syncRoomInBackground(roomId: string): Promise<void> {
    try {
      const { data: room } = await supabase
        .from('chat_rooms')
        .select('*')
        .eq('id', roomId)
        .maybeSingle();

      if (room) {
        await LocalStorageService.saveRoom(room);
      }

      const messages = await this.fetchMessagesFromServer(roomId, 100);

      const reactionsByMessage = await this.getAllReactionsForRoom(roomId);
      for (const msg of messages) {
        if (reactionsByMessage[msg.id]) {
          msg.reactions = reactionsByMessage[msg.id];
        }
      }

      await LocalStorageService.saveMessages(roomId, messages);
    } catch (error) {
      console.error(`Error syncing room ${roomId}:`, error);
    }
  }
}
