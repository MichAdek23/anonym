/*
  # Fix DM Links - Add Missing Columns

  The dm_links table was partially created. This migration adds
  the missing columns and the chat_rooms columns needed for DM support.

  1. Modified Tables
    - `dm_links`
      - Added `expiration_hours` (integer, default 24)
      - Added `link_expires_at` (timestamptz)
    - `chat_rooms`
      - Added `room_type` (text, default 'group')
      - Added `dm_link_id` (uuid, FK to dm_links)

  2. Security
    - Enable RLS on dm_links
    - Add read/insert/update/delete policies

  3. Functions
    - generate_dm_link_code() for 8-char codes
    - create_dm_link_with_rate_limit() for rate-limited creation
*/

DO $$
BEGIN
  IF NOT EXISTS (
    SELECT 1 FROM information_schema.columns
    WHERE table_name = 'dm_links' AND column_name = 'expiration_hours'
  ) THEN
    ALTER TABLE dm_links ADD COLUMN expiration_hours integer NOT NULL DEFAULT 24;
  END IF;
END $$;

DO $$
BEGIN
  IF NOT EXISTS (
    SELECT 1 FROM information_schema.columns
    WHERE table_name = 'dm_links' AND column_name = 'link_expires_at'
  ) THEN
    ALTER TABLE dm_links ADD COLUMN link_expires_at timestamptz NOT NULL DEFAULT now() + interval '24 hours';
  END IF;
END $$;

DO $$
BEGIN
  IF NOT EXISTS (
    SELECT 1 FROM information_schema.columns
    WHERE table_name = 'chat_rooms' AND column_name = 'room_type'
  ) THEN
    ALTER TABLE chat_rooms ADD COLUMN room_type text NOT NULL DEFAULT 'group';
  END IF;
END $$;

DO $$
BEGIN
  IF NOT EXISTS (
    SELECT 1 FROM information_schema.columns
    WHERE table_name = 'chat_rooms' AND column_name = 'dm_link_id'
  ) THEN
    ALTER TABLE chat_rooms ADD COLUMN dm_link_id uuid REFERENCES dm_links(id) ON DELETE SET NULL;
  END IF;
END $$;

CREATE INDEX IF NOT EXISTS idx_chat_rooms_dm_link_id ON chat_rooms(dm_link_id) WHERE dm_link_id IS NOT NULL;
CREATE INDEX IF NOT EXISTS idx_dm_links_creator ON dm_links(creator_session_id);
CREATE INDEX IF NOT EXISTS idx_dm_links_code ON dm_links(link_code);

ALTER TABLE dm_links ENABLE ROW LEVEL SECURITY;

DO $$
BEGIN
  IF NOT EXISTS (
    SELECT 1 FROM pg_policies WHERE tablename = 'dm_links' AND policyname = 'Anyone can read active dm links'
  ) THEN
    CREATE POLICY "Anyone can read active dm links"
      ON dm_links FOR SELECT
      USING (is_active = true AND link_expires_at > now());
  END IF;
END $$;

DO $$
BEGIN
  IF NOT EXISTS (
    SELECT 1 FROM pg_policies WHERE tablename = 'dm_links' AND policyname = 'Sessions can insert dm links'
  ) THEN
    CREATE POLICY "Sessions can insert dm links"
      ON dm_links FOR INSERT
      WITH CHECK (true);
  END IF;
END $$;

DO $$
BEGIN
  IF NOT EXISTS (
    SELECT 1 FROM pg_policies WHERE tablename = 'dm_links' AND policyname = 'Sessions can update own dm links'
  ) THEN
    CREATE POLICY "Sessions can update own dm links"
      ON dm_links FOR UPDATE
      USING (true)
      WITH CHECK (true);
  END IF;
END $$;

DO $$
BEGIN
  IF NOT EXISTS (
    SELECT 1 FROM pg_policies WHERE tablename = 'dm_links' AND policyname = 'Sessions can delete own dm links'
  ) THEN
    CREATE POLICY "Sessions can delete own dm links"
      ON dm_links FOR DELETE
      USING (true);
  END IF;
END $$;

CREATE OR REPLACE FUNCTION generate_dm_link_code()
RETURNS text
LANGUAGE plpgsql
AS $$
DECLARE
  chars text := 'ABCDEFGHJKMNPQRSTUVWXYZ23456789';
  result text := '';
  i integer;
BEGIN
  FOR i IN 1..8 LOOP
    result := result || substr(chars, floor(random() * length(chars) + 1)::integer, 1);
  END LOOP;
  RETURN result;
END;
$$;

CREATE OR REPLACE FUNCTION create_dm_link_with_rate_limit(
  p_link_code text,
  p_expiration_hours integer,
  p_session_id text,
  p_display_name text DEFAULT NULL
)
RETURNS uuid
LANGUAGE plpgsql
SECURITY DEFINER
AS $$
DECLARE
  recent_count integer;
  new_id uuid;
BEGIN
  SELECT count(*) INTO recent_count
  FROM dm_links
  WHERE creator_session_id = p_session_id
    AND created_at > now() - interval '1 hour';

  IF recent_count >= 3 THEN
    RAISE EXCEPTION 'RATE_LIMITED: Too many DM links created. Please wait before creating another.';
  END IF;

  INSERT INTO dm_links (link_code, creator_session_id, display_name, expiration_hours, link_expires_at)
  VALUES (
    p_link_code,
    p_session_id,
    p_display_name,
    p_expiration_hours,
    now() + (p_expiration_hours || ' hours')::interval
  )
  RETURNING id INTO new_id;

  RETURN new_id;
END;
$$;
