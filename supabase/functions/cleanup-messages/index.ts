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

    const { data: expiredMessages, error: fetchError } = await supabase
      .from('messages')
      .select('id, media_url')
      .lt('expires_at', new Date().toISOString());

    if (fetchError) {
      throw fetchError;
    }

    let deletedCount = 0;
    let mediaDeletedCount = 0;

    if (expiredMessages && expiredMessages.length > 0) {
      for (const message of expiredMessages) {
        if (message.media_url) {
          const path = message.media_url.split('/').slice(-2).join('/');
          await supabase.storage.from('chat-media').remove([path]);
          mediaDeletedCount++;
        }
      }

      const { error: deleteError } = await supabase
        .from('messages')
        .delete()
        .lt('expires_at', new Date().toISOString());

      if (deleteError) {
        throw deleteError;
      }

      deletedCount = expiredMessages.length;
    }

    return new Response(
      JSON.stringify({
        success: true,
        messagesDeleted: deletedCount,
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
