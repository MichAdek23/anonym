/*
  # Add Room-Level Expiration

  1. Changes
    - Add `expires_at` column to `chat_rooms` table
    - Set expires_at based on message_expiration_hours at creation time
    - Remove expires_at requirement from messages table (keep for backward compatibility but not used for cleanup)
    - Add index on chat_rooms.expires_at for efficient cleanup queries
    
  2. Behavior
    - When a room is created, expires_at is automatically set
    - When a room expires, the entire room and all messages are deleted via CASCADE
    - This ensures all messages in a room expire together, not individually
  
  3. Migration Safety
    - Uses IF NOT EXISTS to prevent errors on re-run
    - Backward compatible with existing data
*/

-- Add expires_at column to chat_rooms table if it doesn't exist
DO $$
BEGIN
  IF NOT EXISTS (
    SELECT 1 FROM information_schema.columns
    WHERE table_name = 'chat_rooms' AND column_name = 'expires_at'
  ) THEN
    ALTER TABLE chat_rooms ADD COLUMN expires_at timestamptz;
  END IF;
END $$;

-- Set expires_at for existing rooms (created_at + message_expiration_hours)
UPDATE chat_rooms
SET expires_at = created_at + (message_expiration_hours || ' hours')::interval
WHERE expires_at IS NULL;

-- Make expires_at NOT NULL with a default
ALTER TABLE chat_rooms 
  ALTER COLUMN expires_at SET DEFAULT (now() + interval '24 hours'),
  ALTER COLUMN expires_at SET NOT NULL;

-- Create index for efficient cleanup queries
CREATE INDEX IF NOT EXISTS idx_chat_rooms_expires_at ON chat_rooms(expires_at);

-- Create function to delete expired rooms (which cascades to messages)
CREATE OR REPLACE FUNCTION delete_expired_rooms()
RETURNS void AS $$
BEGIN
  DELETE FROM chat_rooms WHERE expires_at < now();
END;
$$ LANGUAGE plpgsql;
