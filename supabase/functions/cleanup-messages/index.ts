import { createClient } from 'npm:@supabase/supabase-js@2.58.0';

const corsHeaders = {
  'Access-Control-Allow-Origin': '*',
  'Access-Control-Allow-Methods': 'GET, POST, PUT, DELETE, OPTIONS',
  'Access-Control-Allow-Headers': 'Content-Type, Authorization, X-Client-Info, Apikey',
};

Deno.serve(async (req: Request) => {
  if (req.method === 'OPTIONS') {
    return new Response(null, {
      status: 200,
      headers: corsHeaders,
    });
  }

  try {
    const supabaseUrl = Deno.env.get('SUPABASE_URL')!;
    const supabaseServiceKey = Deno.env.get('SUPABASE_SERVICE_ROLE_KEY')!;

    const supabase = createClient(supabaseUrl, supabaseServiceKey);

    const { data: expiredRooms, error: fetchError } = await supabase
      .from('chat_rooms')
      .select('id, room_code')
      .lt('expires_at', new Date().toISOString());

    if (fetchError) {
      throw fetchError;
    }

    let roomsDeleted = 0;
    let mediaDeletedCount = 0;

    if (expiredRooms && expiredRooms.length > 0) {
      for (const room of expiredRooms) {
        const { data: roomMessages } = await supabase
          .from('messages')
          .select('media_url')
          .eq('room_id', room.id);

        if (roomMessages) {
          for (const message of roomMessages) {
            if (message.media_url) {
              try {
                const path = message.media_url.split('/').slice(-2).join('/');
                await supabase.storage.from('chat-media').remove([path]);
                mediaDeletedCount++;
              } catch (error) {
                console.error('Error deleting media:', error);
              }
            }
          }
        }
      }

      const { error: deleteError } = await supabase
        .from('chat_rooms')
        .delete()
        .lt('expires_at', new Date().toISOString());

      if (deleteError) {
        throw deleteError;
      }

      roomsDeleted = expiredRooms.length;
    }

    return new Response(
      JSON.stringify({
        success: true,
        roomsDeleted,
        mediaFilesDeleted: mediaDeletedCount,
        timestamp: new Date().toISOString(),
      }),
      {
        headers: {
          ...corsHeaders,
          'Content-Type': 'application/json',
        },
      }
    );
  } catch (error) {
    return new Response(
      JSON.stringify({
        success: false,
        error: error.message,
      }),
      {
        status: 500,
        headers: {
          ...corsHeaders,
          'Content-Type': 'application/json',
        },
      }
    );
  }
});
