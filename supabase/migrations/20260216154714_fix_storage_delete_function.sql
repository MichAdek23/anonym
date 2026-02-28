/*
  # Fix Storage Delete Function

  1. Changes
    - Update delete_message_media() function to use correct storage.delete() signature
    - storage.delete() expects an array of paths, not a single text value
  
  2. Security
    - Maintains SECURITY DEFINER for proper storage access
    - No changes to trigger or permissions
*/

-- Drop and recreate the function with correct signature
CREATE OR REPLACE FUNCTION delete_message_media()
RETURNS trigger
LANGUAGE plpgsql
SECURITY DEFINER
AS $$
DECLARE
  storage_path text;
BEGIN
  -- Only process if message had media
  IF OLD.media_url IS NOT NULL THEN
    -- Extract path from URL (assumes format: .../storage/v1/object/public/chat-media/...)
    storage_path := substring(OLD.media_url from 'chat-media/(.*)$');
    
    IF storage_path IS NOT NULL THEN
      -- Delete from storage (using array syntax)
      PERFORM storage.delete('chat-media', ARRAY[storage_path]);
    END IF;
  END IF;
  
  RETURN OLD;
END;
$$;
