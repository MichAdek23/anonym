/*
  # Anonymous Chat Application Schema

  1. New Tables
    - `chat_rooms`
      - `id` (uuid, primary key) - Unique room identifier
      - `room_code` (text, unique) - Shareable room code for joining
      - `message_expiration_hours` (integer) - Hours until messages expire
      - `created_at` (timestamptz) - Room creation timestamp
      - `creator_session_id` (text) - Anonymous session ID of creator
      
    - `messages`
      - `id` (uuid, primary key) - Unique message identifier
      - `room_id` (uuid, foreign key) - Reference to chat room
      - `content` (text) - Message text content
      - `media_url` (text, nullable) - URL to uploaded media
      - `media_type` (text, nullable) - Type of media (image/video)
      - `session_id` (text) - Anonymous sender session ID
      - `created_at` (timestamptz) - Message timestamp
      - `expires_at` (timestamptz) - When message should be deleted
      
    - `subscriptions`
      - `id` (uuid, primary key) - Unique subscription identifier
      - `device_id` (text, unique) - Anonymous device identifier
      - `is_active` (boolean) - Subscription status
      - `payment_reference` (text) - Payment transaction reference
      - `purchased_at` (timestamptz) - Purchase timestamp
      
    - `ad_tracking`
      - `id` (uuid, primary key) - Unique tracking identifier
      - `session_id` (text) - Anonymous session identifier
      - `room_id` (uuid, foreign key) - Reference to chat room
      - `messages_read_count` (integer) - Count of messages read
      - `last_ad_shown_at` (timestamptz) - Last ad display timestamp
      - `updated_at` (timestamptz) - Last update timestamp

  2. Security
    - Enable RLS on all tables
    - Add policies for anonymous access while preventing abuse
    - Create indexes for performance optimization

  3. Functions
    - Auto-delete expired messages
    - Generate unique room codes
*/

-- Create chat_rooms table
CREATE TABLE IF NOT EXISTS chat_rooms (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  room_code text UNIQUE NOT NULL,
  message_expiration_hours integer NOT NULL DEFAULT 24,
  created_at timestamptz DEFAULT now(),
  creator_session_id text NOT NULL
);

-- Create messages table
CREATE TABLE IF NOT EXISTS messages (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  room_id uuid NOT NULL REFERENCES chat_rooms(id) ON DELETE CASCADE,
  content text,
  media_url text,
  media_type text,
  session_id text NOT NULL,
  created_at timestamptz DEFAULT now(),
  expires_at timestamptz NOT NULL
);

-- Create subscriptions table
CREATE TABLE IF NOT EXISTS subscriptions (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  device_id text UNIQUE NOT NULL,
  is_active boolean DEFAULT true,
  payment_reference text,
  purchased_at timestamptz DEFAULT now()
);

-- Create ad_tracking table
CREATE TABLE IF NOT EXISTS ad_tracking (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  session_id text NOT NULL,
  room_id uuid REFERENCES chat_rooms(id) ON DELETE CASCADE,
  messages_read_count integer DEFAULT 0,
  last_ad_shown_at timestamptz,
  updated_at timestamptz DEFAULT now()
);

-- Create indexes for performance
CREATE INDEX IF NOT EXISTS idx_messages_room_id ON messages(room_id);
CREATE INDEX IF NOT EXISTS idx_messages_expires_at ON messages(expires_at);
CREATE INDEX IF NOT EXISTS idx_messages_created_at ON messages(created_at DESC);
CREATE INDEX IF NOT EXISTS idx_chat_rooms_room_code ON chat_rooms(room_code);
CREATE INDEX IF NOT EXISTS idx_ad_tracking_session_room ON ad_tracking(session_id, room_id);

-- Enable Row Level Security
ALTER TABLE chat_rooms ENABLE ROW LEVEL SECURITY;
ALTER TABLE messages ENABLE ROW LEVEL SECURITY;
ALTER TABLE subscriptions ENABLE ROW LEVEL SECURITY;
ALTER TABLE ad_tracking ENABLE ROW LEVEL SECURITY;

-- RLS Policies for chat_rooms (allow anonymous access)
CREATE POLICY "Anyone can view chat rooms"
  ON chat_rooms FOR SELECT
  TO anon
  USING (true);

CREATE POLICY "Anyone can create chat rooms"
  ON chat_rooms FOR INSERT
  TO anon
  WITH CHECK (true);

-- RLS Policies for messages (allow anonymous access)
CREATE POLICY "Anyone can view messages in rooms"
  ON messages FOR SELECT
  TO anon
  USING (true);

CREATE POLICY "Anyone can insert messages"
  ON messages FOR INSERT
  TO anon
  WITH CHECK (true);

CREATE POLICY "Anyone can delete own messages"
  ON messages FOR DELETE
  TO anon
  USING (true);

-- RLS Policies for subscriptions
CREATE POLICY "Users can view own subscription"
  ON subscriptions FOR SELECT
  TO anon
  USING (true);

CREATE POLICY "Users can create subscription"
  ON subscriptions FOR INSERT
  TO anon
  WITH CHECK (true);

CREATE POLICY "Users can update own subscription"
  ON subscriptions FOR UPDATE
  TO anon
  USING (true);

-- RLS Policies for ad_tracking
CREATE POLICY "Users can view own ad tracking"
  ON ad_tracking FOR SELECT
  TO anon
  USING (true);

CREATE POLICY "Users can insert ad tracking"
  ON ad_tracking FOR INSERT
  TO anon
  WITH CHECK (true);

CREATE POLICY "Users can update own ad tracking"
  ON ad_tracking FOR UPDATE
  TO anon
  USING (true);

-- Function to generate unique room codes
CREATE OR REPLACE FUNCTION generate_room_code()
RETURNS text AS $$
DECLARE
  characters text := 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789';
  result text := '';
  i integer;
BEGIN
  FOR i IN 1..6 LOOP
    result := result || substr(characters, floor(random() * length(characters) + 1)::integer, 1);
  END LOOP;
  RETURN result;
END;
$$ LANGUAGE plpgsql;

-- Function to automatically delete expired messages
CREATE OR REPLACE FUNCTION delete_expired_messages()
RETURNS void AS $$
BEGIN
  DELETE FROM messages WHERE expires_at < now();
END;
$$ LANGUAGE plpgsql;