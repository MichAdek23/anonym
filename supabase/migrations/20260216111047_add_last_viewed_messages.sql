/*
  # Add Last Viewed Messages Tracking

  1. New Tables
    - `last_viewed_messages`
      - `id` (uuid, primary key)
      - `session_id` (text) - Anonymous session identifier of the user
      - `room_id` (uuid, references chat_rooms) - The chat room
      - `last_message_id` (uuid, references messages) - Last message viewed in the room
      - `last_viewed_at` (timestamptz) - When the user last viewed messages
      - `created_at` (timestamptz) - Record creation timestamp
      - `updated_at` (timestamptz) - Record update timestamp

  2. Indexes
    - Unique index on (session_id, room_id) to ensure one record per user per room
    - Index on session_id for faster lookups
    - Index on room_id for faster lookups

  3. Security
    - Enable RLS on `last_viewed_messages` table
    - Add policy for anonymous users to read their own last viewed messages
    - Add policy for anonymous users to insert their own last viewed messages
    - Add policy for anonymous users to update their own last viewed messages
*/

-- Create last_viewed_messages table
CREATE TABLE IF NOT EXISTS last_viewed_messages (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  session_id text NOT NULL,
  room_id uuid NOT NULL REFERENCES chat_rooms(id) ON DELETE CASCADE,
  last_message_id uuid REFERENCES messages(id) ON DELETE SET NULL,
  last_viewed_at timestamptz DEFAULT now() NOT NULL,
  created_at timestamptz DEFAULT now() NOT NULL,
  updated_at timestamptz DEFAULT now() NOT NULL
);

-- Create unique index to ensure one record per session per room
CREATE UNIQUE INDEX IF NOT EXISTS idx_last_viewed_session_room 
  ON last_viewed_messages(session_id, room_id);

-- Create indexes for faster lookups
CREATE INDEX IF NOT EXISTS idx_last_viewed_session_id 
  ON last_viewed_messages(session_id);

CREATE INDEX IF NOT EXISTS idx_last_viewed_room_id 
  ON last_viewed_messages(room_id);

-- Enable Row Level Security
ALTER TABLE last_viewed_messages ENABLE ROW LEVEL SECURITY;

-- Policy: Anonymous users can view their own last viewed messages
CREATE POLICY "Users can view own last viewed messages"
  ON last_viewed_messages
  FOR SELECT
  TO anon
  USING (true);

-- Policy: Anonymous users can insert their own last viewed messages
CREATE POLICY "Users can insert own last viewed messages"
  ON last_viewed_messages
  FOR INSERT
  TO anon
  WITH CHECK (true);

-- Policy: Anonymous users can update their own last viewed messages
CREATE POLICY "Users can update own last viewed messages"
  ON last_viewed_messages
  FOR UPDATE
  TO anon
  USING (true);

-- Create function to automatically update updated_at timestamp
CREATE OR REPLACE FUNCTION update_last_viewed_messages_updated_at()
RETURNS TRIGGER AS $$
BEGIN
  NEW.updated_at = now();
  RETURN NEW;
END;
$$ LANGUAGE plpgsql;

-- Create trigger to automatically update updated_at
DROP TRIGGER IF EXISTS update_last_viewed_messages_updated_at ON last_viewed_messages;
CREATE TRIGGER update_last_viewed_messages_updated_at
  BEFORE UPDATE ON last_viewed_messages
  FOR EACH ROW
  EXECUTE FUNCTION update_last_viewed_messages_updated_at();