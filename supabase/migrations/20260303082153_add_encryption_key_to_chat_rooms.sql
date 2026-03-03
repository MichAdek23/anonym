/*
  # Add encryption key storage to chat rooms

  1. Modified Tables
    - `chat_rooms`
      - Added `encryption_key` (text, nullable) - stores the base64url-encoded AES-256-GCM encryption key for the room
  
  2. Security
    - Encryption key is stored server-side so any participant can retrieve it and decrypt messages
    - Existing RLS policies continue to apply

  3. Notes
    - Existing rooms without keys will continue to derive keys from room codes client-side
    - New rooms will store the key in the database at creation time
*/

DO $$
BEGIN
  IF NOT EXISTS (
    SELECT 1 FROM information_schema.columns
    WHERE table_name = 'chat_rooms' AND column_name = 'encryption_key'
  ) THEN
    ALTER TABLE chat_rooms ADD COLUMN encryption_key text;
  END IF;
END $$;
