import { supabase } from './supabase';
import { SessionManager } from './sessionManager';
import { ChatRoom, Message, DmLink } from '@/types/database';
import { LocalStorageService } from './localStorageService';
import { MessageQueue } from './messageQueue';
import { OfflineService } from './offlineService';
import { parseUTCDate } from './dateUtils';
import { decryptMessages, getRoomKey, decryptMessage, isEncrypted, deriveKeyFromCode, storeRoomKey } from './encryption';

export class DatabaseService {

  static async createChatRoom(
    messageExpirationHours: number = 24
  ): Promise<{ room: ChatRoom | null; rateLimitError?: string }> {
    const sessionId = await SessionManager.getSessionId();
    const roomCode = await this.generateUniqueRoomCode();

    const { data: roomId, error } = await supabase.rpc('create_room_with_rate_limit', {
      p_room_code: roomCode,
      p_expiration_hours: messageExpirationHours,
      p_session_id: sessionId,
    });

    if (error) {
      if (error.message?.includes('RATE_LIMITED')) {
        return {
          room: null,
          rateLimitError: 'Too many rooms created. Please wait before creating another room.',
        };
      }
      console.error('Error creating chat room:', error);
      return { room: null };
    }

    const { data: room } = await supabase
      .from('chat_rooms')
      .select('*')
      .eq('id', roomId)
      .maybeSingle();

    if (room) {
      const key = await deriveKeyFromCode(room.room_code);
      await supabase
        .from('chat_rooms')
        .update({ encryption_key: key } as any)
        .eq('id', room.id);
      room.encryption_key = key;
      await storeRoomKey(room.id, key);
    }

    return { room };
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

    if (data.expires_at && parseUTCDate(data.expires_at) < new Date()) {
      return null;
    }

    if (data.encryption_key) {
      await storeRoomKey(data.id, data.encryption_key);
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
      roomExpiresAt = parseUTCDate(room.expires_at);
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
    await decryptMessages(localMessages, roomId);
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
        await decryptMessages(localMessages, roomId);
        return localMessages;
      }

      const messages = (data as Message[]) || [];
      this.populateReplyTo(messages);
      await decryptMessages(messages, roomId);
      await LocalStorageService.saveMessages(roomId, messages);
      return messages;
    } catch {
      const localMessages = await LocalStorageService.getMessages(roomId);
      this.populateReplyTo(localMessages);
      await decryptMessages(localMessages, roomId);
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
        async (payload) => {
          const message = payload.new as Message;

          const roomKey = await getRoomKey(roomId);
          if (roomKey && message.content && isEncrypted(message.content)) {
            message.content = await decryptMessage(message.content, roomKey);
          }

          if (message.reply_to_id) {
            supabase
              .from('messages')
              .select('id, content, media_url, media_type')
              .eq('id', message.reply_to_id)
              .maybeSingle()
              .then(async ({ data: parentMsg }) => {
                if (parentMsg) {
                  if (roomKey && parentMsg.content && isEncrypted(parentMsg.content)) {
                    parentMsg.content = await decryptMessage(parentMsg.content, roomKey);
                  }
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

  static async createDmLink(
    expirationHours: number = 24,
    displayName?: string
  ): Promise<{ link: DmLink | null; rateLimitError?: string }> {
    const sessionId = await SessionManager.getSessionId();
    const linkCode = await this.generateUniqueDmLinkCode();

    const { data: linkId, error } = await supabase.rpc('create_dm_link_with_rate_limit', {
      p_link_code: linkCode,
      p_expiration_hours: expirationHours,
      p_session_id: sessionId,
      p_display_name: displayName || null,
    });

    if (error) {
      if (error.message?.includes('RATE_LIMITED')) {
        return {
          link: null,
          rateLimitError: 'Too many DM links created. Please wait before creating another.',
        };
      }
      console.error('Error creating DM link:', error);
      return { link: null };
    }

    const { data: link } = await supabase
      .from('dm_links')
      .select('*')
      .eq('id', linkId)
      .maybeSingle();

    return { link };
  }

  static async getDmLinkByCode(linkCode: string): Promise<DmLink | null> {
    const { data, error } = await supabase
      .from('dm_links')
      .select('*')
      .eq('link_code', linkCode.toUpperCase())
      .maybeSingle();

    if (error || !data) return null;
    if (parseUTCDate(data.link_expires_at) < new Date()) return null;
    if (!data.is_active) return null;

    return data;
  }

  static async getOrCreateDmRoom(dmLinkId: string): Promise<ChatRoom | null> {
    const sessionId = await SessionManager.getSessionId();

    const { data: dmLink } = await supabase
      .from('dm_links')
      .select('*')
      .eq('id', dmLinkId)
      .maybeSingle();

    if (!dmLink) return null;

    if (dmLink.creator_session_id === sessionId) {
      return null;
    }

    const { data: existingRoom } = await supabase
      .from('chat_rooms')
      .select('*')
      .eq('dm_link_id', dmLinkId)
      .eq('creator_session_id', sessionId)
      .maybeSingle();

    if (existingRoom) {
      if (existingRoom.expires_at && parseUTCDate(existingRoom.expires_at) < new Date()) {
        return null;
      }
      return existingRoom;
    }

    const roomCode = await this.generateUniqueRoomCode();
    const expirationHours = dmLink.expiration_hours;

    const dmKey = await deriveKeyFromCode(dmLink.link_code);

    const { data: newRoom, error } = await supabase
      .from('chat_rooms')
      .insert({
        room_code: roomCode,
        message_expiration_hours: expirationHours,
        creator_session_id: sessionId,
        expires_at: new Date(Date.now() + expirationHours * 60 * 60 * 1000).toISOString(),
        room_type: 'dm',
        dm_link_id: dmLinkId,
        encryption_key: dmKey,
      } as any)
      .select('*')
      .single();

    if (error) {
      console.error('Error creating DM room:', error);
      return null;
    }

    if (newRoom) {
      await storeRoomKey(newRoom.id, dmKey);
    }

    return newRoom;
  }

  static async getDmConversations(dmLinkId: string): Promise<ChatRoom[]> {
    const { data, error } = await supabase
      .from('chat_rooms')
      .select('*')
      .eq('dm_link_id', dmLinkId)
      .eq('room_type', 'dm')
      .order('created_at', { ascending: false });

    if (error) {
      console.error('Error fetching DM conversations:', error);
      return [];
    }

    return data || [];
  }

  static async getMyDmLinks(): Promise<DmLink[]> {
    const sessionId = await SessionManager.getSessionId();

    const { data, error } = await supabase
      .from('dm_links')
      .select('*')
      .eq('creator_session_id', sessionId)
      .order('created_at', { ascending: false });

    if (error) {
      console.error('Error fetching DM links:', error);
      return [];
    }

    return data || [];
  }

  static async toggleDmLink(linkId: string, isActive: boolean): Promise<void> {
    await supabase
      .from('dm_links')
      .update({ is_active: isActive })
      .eq('id', linkId);
  }

  private static async generateUniqueDmLinkCode(): Promise<string> {
    const { data } = await supabase.rpc('generate_dm_link_code');
    return data || this.generateRandomDmCode();
  }

  private static generateRandomDmCode(): string {
    const characters = 'ABCDEFGHJKMNPQRSTUVWXYZ23456789';
    let result = '';
    for (let i = 0; i < 8; i++) {
      result += characters.charAt(Math.floor(Math.random() * characters.length));
    }
    return result;
  }
}
