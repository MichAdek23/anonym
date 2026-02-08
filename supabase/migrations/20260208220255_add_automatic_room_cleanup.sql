/*
  # Add Automatic Room Cleanup

  1. Changes
    - Enable pg_cron extension for scheduled tasks
    - Create a scheduled job to delete expired rooms every hour
    - Cleanup includes:
      - Deleting messages associated with expired rooms
      - Deleting message reactions
      - Deleting the expired rooms themselves
      - Storage cleanup is handled by the edge function
  
  2. Security
    - Uses database triggers and scheduled jobs
    - Runs with proper permissions
  
  3. Notes
    - The pg_cron job runs every hour at minute 0
    - Expired rooms are identified by expires_at < now()
    - All related data is cascaded automatically via foreign keys
*/

-- Enable pg_cron extension if not already enabled
CREATE EXTENSION IF NOT EXISTS pg_cron;

-- Create a function to clean up expired rooms
CREATE OR REPLACE FUNCTION cleanup_expired_rooms()
RETURNS void
LANGUAGE plpgsql
SECURITY DEFINER
AS $$
BEGIN
  -- Delete expired rooms (cascades to messages and reactions)
  DELETE FROM chat_rooms
  WHERE expires_at < now();
END;
$$;

-- Schedule the cleanup to run every hour
SELECT cron.schedule(
  'cleanup-expired-rooms',
  '0 * * * *',
  'SELECT cleanup_expired_rooms();'
);