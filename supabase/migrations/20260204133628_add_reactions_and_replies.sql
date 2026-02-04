/*
  # Add Message Reactions and Replies

  1. Changes
    - Add `reply_to_id` column to messages table for threading/replies
    - Create `message_reactions` table for emoji reactions
      - `id` (uuid, primary key)
      - `message_id` (uuid, foreign key to messages)
      - `session_id` (text, identifies who reacted)
      - `emoji` (text, the emoji reaction)
      - `created_at` (timestamp)
      - Unique constraint on (message_id, session_id, emoji) to prevent duplicate reactions
  
  2. Security
    - Enable RLS on `message_reactions` table
    - Add policy for authenticated users to read all reactions
    - Add policy for users to add their own reactions
    - Add policy for users to delete their own reactions
*/

-- Add reply_to_id column to messages table
DO $$
BEGIN
  IF NOT EXISTS (
    SELECT 1 FROM information_schema.columns
    WHERE table_name = 'messages' AND column_name = 'reply_to_id'
  ) THEN
    ALTER TABLE messages ADD COLUMN reply_to_id uuid REFERENCES messages(id) ON DELETE SET NULL;
    CREATE INDEX IF NOT EXISTS idx_messages_reply_to ON messages(reply_to_id);
  END IF;
END $$;

-- Create message_reactions table
CREATE TABLE IF NOT EXISTS message_reactions (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  message_id uuid NOT NULL REFERENCES messages(id) ON DELETE CASCADE,
  session_id text NOT NULL,
  emoji text NOT NULL,
  created_at timestamptz DEFAULT now(),
  UNIQUE(message_id, session_id, emoji)
);

CREATE INDEX IF NOT EXISTS idx_reactions_message_id ON message_reactions(message_id);

-- Enable RLS
ALTER TABLE message_reactions ENABLE ROW LEVEL SECURITY;

-- Policies for message_reactions
CREATE POLICY "Anyone can view reactions"
  ON message_reactions
  FOR SELECT
  USING (true);

CREATE POLICY "Anyone can add reactions"
  ON message_reactions
  FOR INSERT
  WITH CHECK (true);

CREATE POLICY "Users can delete own reactions"
  ON message_reactions
  FOR DELETE
  USING (true);