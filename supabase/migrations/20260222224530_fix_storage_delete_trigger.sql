/*
  # Fix Storage Delete Trigger (500 Error)

  1. Problem
    - The `delete_message_media` trigger function calls `storage.delete()` 
      which does not exist as a PostgreSQL function in Supabase
    - This causes a 500 Internal Server Error whenever a message with 
      media is deleted (e.g., expired message cleanup, room deletion)

  2. Fix
    - Replace `storage.delete()` call with direct DELETE from `storage.objects` table
    - This is the correct way to remove files from Supabase Storage via SQL

  3. Security
    - Maintains SECURITY DEFINER for proper storage table access
    - No changes to the trigger binding itself
*/

CREATE OR REPLACE FUNCTION delete_message_media()
RETURNS trigger
LANGUAGE plpgsql
SECURITY DEFINER
AS $$
DECLARE
  storage_path text;
BEGIN
  IF OLD.media_url IS NOT NULL THEN
    storage_path := substring(OLD.media_url from 'chat-media/(.*)$');
    
    IF storage_path IS NOT NULL THEN
      DELETE FROM storage.objects
      WHERE bucket_id = 'chat-media'
        AND name = storage_path;
    END IF;
  END IF;
  
  RETURN OLD;
END;
$$;
