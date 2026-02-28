import { supabase } from './supabase';
import { SessionManager } from './sessionManager';

export interface LastViewedMessage {
  id: string;
  session_id: string;
  room_id: string;
  last_message_id: string | null;
  last_viewed_at: string;
  created_at: string;
  updated_at: string;
}

export class LastViewedService {
  static async updateLastViewed(roomId: string, messageId: string): Promise<void> {
    try {
      const sessionId = await SessionManager.getSessionId();

      const { error } = await supabase
        .from('last_viewed_messages')
        .upsert(
          {
            session_id: sessionId,
            room_id: roomId,
            last_message_id: messageId,
            last_viewed_at: new Date().toISOString(),
          },
          {
            onConflict: 'session_id,room_id',
          }
        );

      if (error) {
        console.error('Error updating last viewed message:', error);
      }
    } catch (error) {
      console.error('Error in updateLastViewed:', error);
    }
  }

  static async getLastViewed(roomId: string): Promise<LastViewedMessage | null> {
    try {
      const sessionId = await SessionManager.getSessionId();

      const { data, error } = await supabase
        .from('last_viewed_messages')
        .select('*')
        .eq('session_id', sessionId)
        .eq('room_id', roomId)
        .maybeSingle();

      if (error) {
        console.error('Error getting last viewed message:', error);
        return null;
      }

      return data;
    } catch (error) {
      console.error('Error in getLastViewed:', error);
      return null;
    }
  }

  static async getUnreadCounts(): Promise<Map<string, number>> {
    try {
      const sessionId = await SessionManager.getSessionId();
      const activeRooms = await SessionManager.getActiveRooms();

      if (activeRooms.length === 0) {
        return new Map();
      }

      const { data: lastViewedData, error: lastViewedError } = await supabase
        .from('last_viewed_messages')
        .select('room_id, last_message_id, last_viewed_at')
        .eq('session_id', sessionId)
        .in('room_id', activeRooms);

      if (lastViewedError) {
        console.error('Error getting last viewed messages:', lastViewedError);
        return new Map();
      }

      const unreadCounts = new Map<string, number>();

      for (const room of activeRooms) {
        const lastViewed = lastViewedData?.find(lv => lv.room_id === room);

        if (!lastViewed) {
          const { count, error } = await supabase
            .from('messages')
            .select('*', { count: 'exact', head: true })
            .eq('room_id', room)
            .neq('session_id', sessionId);

          if (!error && count) {
            unreadCounts.set(room, count);
          }
        } else {
          const { count, error } = await supabase
            .from('messages')
            .select('*', { count: 'exact', head: true })
            .eq('room_id', room)
            .neq('session_id', sessionId)
            .gt('created_at', lastViewed.last_viewed_at);

          if (!error && count) {
            unreadCounts.set(room, count);
          }
        }
      }

      return unreadCounts;
    } catch (error) {
      console.error('Error in getUnreadCounts:', error);
      return new Map();
    }
  }

  static async getUnreadCountsForRooms(roomIds: string[]): Promise<Map<string, number>> {
    if (roomIds.length === 0) return new Map();

    try {
      const sessionId = await SessionManager.getSessionId();
      const unreadCounts = new Map<string, number>();

      const { data: lastViewedData } = await supabase
        .from('last_viewed_messages')
        .select('room_id, last_viewed_at')
        .eq('session_id', sessionId)
        .in('room_id', roomIds);

      const lastViewedMap = new Map<string, string>();
      lastViewedData?.forEach((lv) => {
        lastViewedMap.set(lv.room_id, lv.last_viewed_at);
      });

      for (const roomId of roomIds) {
        const lastViewedAt = lastViewedMap.get(roomId);
        let query = supabase
          .from('messages')
          .select('*', { count: 'exact', head: true })
          .eq('room_id', roomId)
          .neq('session_id', sessionId);

        if (lastViewedAt) {
          query = query.gt('created_at', lastViewedAt);
        }

        const { count, error } = await query;
        if (!error && count && count > 0) {
          unreadCounts.set(roomId, count);
        }
      }

      return unreadCounts;
    } catch (error) {
      console.error('Error in getUnreadCountsForRooms:', error);
      return new Map();
    }
  }

  static async markRoomAsRead(roomId: string): Promise<void> {
    try {
      const sessionId = await SessionManager.getSessionId();

      const { data: latestMessage } = await supabase
        .from('messages')
        .select('id, created_at')
        .eq('room_id', roomId)
        .order('created_at', { ascending: false })
        .limit(1)
        .maybeSingle();

      if (latestMessage) {
        await this.updateLastViewed(roomId, latestMessage.id);
      }
    } catch (error) {
      console.error('Error in markRoomAsRead:', error);
    }
  }
}
