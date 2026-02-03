export interface ChatRoom {
  id: string;
  room_code: string;
  message_expiration_hours: number;
  created_at: string;
  creator_session_id: string;
}

export interface Message {
  id: string;
  room_id: string;
  content: string | null;
  media_url: string | null;
  media_type: 'image' | 'video' | null;
  session_id: string;
  created_at: string;
  expires_at: string;
  pending?: boolean;
}

export interface Subscription {
  id: string;
  device_id: string;
  is_active: boolean;
  payment_reference: string | null;
  purchased_at: string;
}

export interface AdTracking {
  id: string;
  session_id: string;
  room_id: string;
  messages_read_count: number;
  last_ad_shown_at: string | null;
  updated_at: string;
}

export type Json =
  | string
  | number
  | boolean
  | null
  | { [key: string]: Json | undefined }
  | Json[];

export interface Database {
  public: {
    Tables: {
      chat_rooms: {
        Row: ChatRoom;
        Insert: Omit<ChatRoom, 'id' | 'created_at'> & Partial<Pick<ChatRoom, 'created_at'>>;
        Update: Partial<Omit<ChatRoom, 'id' | 'created_at'>>;
      };
      messages: {
        Row: Message;
        Insert: Omit<Message, 'id' | 'created_at'> & Partial<Pick<Message, 'created_at'>>;
        Update: Partial<Omit<Message, 'id' | 'created_at'>>;
      };
      subscriptions: {
        Row: Subscription;
        Insert: Omit<Subscription, 'id' | 'purchased_at'> & Partial<Pick<Subscription, 'purchased_at'>>;
        Update: Partial<Omit<Subscription, 'id' | 'purchased_at'>>;
      };
      ad_tracking: {
        Row: AdTracking;
        Insert: Omit<AdTracking, 'id' | 'updated_at'> & Partial<Pick<AdTracking, 'updated_at'>>;
        Update: Partial<Omit<AdTracking, 'id' | 'updated_at'>>;
      };
    };
    Functions: {
      generate_room_code: {
        Args: Record<string, never>;
        Returns: string;
      };
      delete_expired_messages: {
        Args: Record<string, never>;
        Returns: void;
      };
    };
  };
}
