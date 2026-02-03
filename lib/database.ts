import { supabase } from './supabase';
import { SessionManager } from './sessionManager';
import { ChatRoom, Message } from '@/types/database';

export class DatabaseService {
  static async createChatRoom(
    messageExpirationHours: number = 24
  ): Promise<ChatRoom | null> {
    const sessionId = await SessionManager.getSessionId();
    const roomCode = await this.generateUniqueRoomCode();

    const { data, error } = await supabase
      .from('chat_rooms')
      .insert({
        room_code: roomCode,
        message_expiration_hours: messageExpirationHours,
        creator_session_id: sessionId,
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

    return data;
  }

  static async sendMessage(
    roomId: string,
    content: string | null,
    mediaUrl: string | null = null,
    mediaType: 'image' | 'video' | null = null
  ): Promise<Message | null> {
    console.log('Sending message:', { roomId, content, mediaUrl, mediaType });
    const sessionId = await SessionManager.getSessionId();

    const { data: room } = await supabase
      .from('chat_rooms')
      .select('message_expiration_hours')
      .eq('id', roomId)
      .maybeSingle() as any;

    if (!room) {
      console.error('Room not found:', roomId);
      return null;
    }

    const expiresAt = new Date();
    expiresAt.setHours(expiresAt.getHours() + room.message_expiration_hours);

    const messageData = {
      room_id: roomId,
      content,
      media_url: mediaUrl,
      media_type: mediaType,
      session_id: sessionId,
      expires_at: expiresAt.toISOString(),
    };

    console.log('Inserting message:', messageData);

    const { data, error } = await supabase
      .from('messages')
      .insert(messageData as any)
      .select()
      .maybeSingle();

    if (error) {
      console.error('Error sending message:', error);
      return null;
    }

    console.log('Message sent successfully:', data);
    return data;
  }

  static async getMessages(roomId: string, limit: number = 50): Promise<Message[]> {
    console.log('Fetching messages for room:', roomId, 'Type:', typeof roomId);

    const query = supabase
      .from('messages')
      .select('*')
      .eq('room_id', roomId)
      .order('created_at', { ascending: false })
      .limit(limit);

    console.log('Query built for room_id:', roomId);

    const { data, error } = await query;

    if (error) {
      console.error('Error fetching messages:', error);
      return [];
    }

    console.log('Messages fetched:', data?.length || 0, data);

    // Also try to fetch all messages to see if any exist
    const { data: allMessages } = await supabase
      .from('messages')
      .select('*')
      .limit(5);
    console.log('Sample of all messages in DB:', allMessages);

    return data || [];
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
        (payload) => {
          console.log('Realtime message received:', payload);
          onMessage(payload.new as Message);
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
}
