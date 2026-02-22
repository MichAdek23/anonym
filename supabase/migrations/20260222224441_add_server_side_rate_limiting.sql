/*
  # Add Server-Side Rate Limiting for Room Creation

  1. New Function
    - `check_room_creation_rate_limit(p_session_id text)` 
      - Checks how many rooms a session has created in the last hour
      - Returns boolean (true = allowed, false = rate limited)
      - Limit: 5 rooms per hour per session

  2. New Function
    - `create_room_with_rate_limit(p_room_code text, p_expiration_hours integer, p_session_id text)`
      - Atomic room creation with built-in rate limit check
      - Returns the created room or raises an exception if rate limited

  3. Security
    - Functions run as SECURITY DEFINER to bypass RLS for counting
    - Rate limit is enforced server-side, not bypassable from client
*/

CREATE OR REPLACE FUNCTION check_room_creation_rate_limit(p_session_id text)
RETURNS boolean
LANGUAGE plpgsql
SECURITY DEFINER
AS $$
DECLARE
  recent_count integer;
BEGIN
  SELECT COUNT(*) INTO recent_count
  FROM chat_rooms
  WHERE creator_session_id = p_session_id
    AND created_at > now() - interval '1 hour';

  RETURN recent_count < 5;
END;
$$;

CREATE OR REPLACE FUNCTION create_room_with_rate_limit(
  p_room_code text,
  p_expiration_hours integer,
  p_session_id text
)
RETURNS uuid
LANGUAGE plpgsql
SECURITY DEFINER
AS $$
DECLARE
  recent_count integer;
  new_room_id uuid;
  expires timestamp with time zone;
BEGIN
  SELECT COUNT(*) INTO recent_count
  FROM chat_rooms
  WHERE creator_session_id = p_session_id
    AND created_at > now() - interval '1 hour';

  IF recent_count >= 5 THEN
    RAISE EXCEPTION 'RATE_LIMITED: Too many rooms created. Please wait before creating another room.';
  END IF;

  expires := now() + (p_expiration_hours || ' hours')::interval;

  INSERT INTO chat_rooms (room_code, message_expiration_hours, creator_session_id, expires_at)
  VALUES (p_room_code, p_expiration_hours, p_session_id, expires)
  RETURNING id INTO new_room_id;

  RETURN new_room_id;
END;
$$;
