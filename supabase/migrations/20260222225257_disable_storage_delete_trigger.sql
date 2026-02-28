/*
  # Disable Broken Storage Delete Trigger

  1. Problem
    - The `delete_message_media` trigger attempts to delete from `storage.objects` directly
    - Supabase's `storage.protect_delete()` guard blocks all direct SQL deletes on storage tables
    - This causes a 500 error on any message deletion when the message has media

  2. Fix
    - Drop the `on_message_deleted` trigger entirely
    - Media cleanup is already handled correctly by the `cleanup-messages` edge function 
      which uses the proper Storage API (`supabase.storage.from().remove()`)
    - Replace the function body with a safe no-op that just returns OLD

  3. Impact
    - Message deletion will no longer fail with 500 errors
    - Orphaned storage files from individually deleted messages will be cleaned up 
      by the periodic cleanup edge function
*/

DROP TRIGGER IF EXISTS on_message_deleted ON messages;

CREATE OR REPLACE FUNCTION delete_message_media()
RETURNS trigger
LANGUAGE plpgsql
SECURITY DEFINER
AS $$
BEGIN
  RETURN OLD;
END;
$$;
