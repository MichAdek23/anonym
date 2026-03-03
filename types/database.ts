export interface ChatRoom {
  id: string;
  room_code: string;
  message_expiration_hours: number;
  created_at: string;
  creator_session_id: string;
  expires_at: string;
  room_type: 'group' | 'dm';
  dm_link_id: string | null;
  encryption_key: string | null;
}

export interface DmLink {
  id: string;
  link_code: string;
  creator_session_id: string;
  display_name: string | null;
  expiration_hours: number;
  is_active: boolean;
  link_expires_at: string;
  created_at: string;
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
  reply_to_id?: string | null;
  pending?: boolean;
  uploading?: boolean;
  uploadFailed?: boolean;
  reactions?: MessageReaction[];
  reply_to?: Message;
}

export interface MessageReaction {
  id: string;
  message_id: string;
  session_id: string;
  emoji: string;
  created_at: string;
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

export interface LastViewedMessage {
  id: string;
  session_id: string;
  room_id: string;
  last_message_id: string | null;
  last_viewed_at: string;
  created_at: string;
  updated_at: string;
}

export interface PremiumSubscription {
  id: string;
  session_id: string;
  payment_reference: string;
  amount: number;
  status: string;
  payment_email: string | null;
  metadata: Json;
  created_at: string;
  verified_at: string | null;
}

export interface ProductKey {
  id: string;
  product_key: string;
  payment_reference: string;
  email: string;
  activated_device_id: string | null;
  activated_at: string | null;
  expires_at: string;
  created_at: string;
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
      premium_subscriptions: {
        Row: PremiumSubscription;
        Insert: Omit<PremiumSubscription, 'id' | 'created_at' | 'verified_at'> & Partial<Pick<PremiumSubscription, 'created_at' | 'verified_at'>>;
        Update: Partial<Omit<PremiumSubscription, 'id' | 'created_at'>>;
      };
      product_keys: {
        Row: ProductKey;
        Insert: Omit<ProductKey, 'id' | 'created_at' | 'activated_device_id' | 'activated_at'> & Partial<Pick<ProductKey, 'created_at' | 'activated_device_id' | 'activated_at'>>;
        Update: Partial<Omit<ProductKey, 'id' | 'created_at'>>;
      };
      message_reactions: {
        Row: MessageReaction;
        Insert: Omit<MessageReaction, 'id' | 'created_at'> & Partial<Pick<MessageReaction, 'created_at'>>;
        Update: Partial<Omit<MessageReaction, 'id' | 'created_at'>>;
      };
      last_viewed_messages: {
        Row: LastViewedMessage;
        Insert: Omit<LastViewedMessage, 'id' | 'created_at' | 'updated_at'> & Partial<Pick<LastViewedMessage, 'created_at' | 'updated_at'>>;
        Update: Partial<Omit<LastViewedMessage, 'id' | 'created_at'>>;
      };
      dm_links: {
        Row: DmLink;
        Insert: Omit<DmLink, 'id' | 'created_at'> & Partial<Pick<DmLink, 'created_at'>>;
        Update: Partial<Omit<DmLink, 'id' | 'created_at'>>;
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
