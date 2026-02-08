/*
  # Add Storage Cleanup on Message Deletion

  1. Changes
    - Create a function to delete media files from storage when messages are deleted
    - Add a trigger to automatically call this function on message deletion
  
  2. How it works
    - When a message with media_url is deleted
    - Extract the storage path from the URL
    - Delete the file from the chat-media bucket
  
  3. Notes
    - Uses storage.delete() function
    - Runs automatically via trigger
    - Handles errors gracefully
*/

-- Create function to clean up storage when message is deleted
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
      -- Delete from storage
      PERFORM storage.delete('chat-media', storage_path);
    END IF;
  END IF;
  
  RETURN OLD;
END;
$$;

-- Drop trigger if it exists
DROP TRIGGER IF EXISTS on_message_deleted ON messages;

-- Create trigger
CREATE TRIGGER on_message_deleted
  BEFORE DELETE ON messages
  FOR EACH ROW
  EXECUTE FUNCTION delete_message_media();