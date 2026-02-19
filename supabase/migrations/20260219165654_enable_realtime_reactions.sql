/*
  # Enable Realtime for message_reactions Table

  1. Changes
    - Add message_reactions to the supabase_realtime publication so that
      reaction add/remove events are broadcast to all subscribed clients instantly

  2. Notes
    - The messages table was already added to this publication in a prior migration
    - This ensures the existing reactionsChannelRef subscription in the chat screen
      receives live postgres_changes events without needing a page refresh
*/

ALTER PUBLICATION supabase_realtime ADD TABLE message_reactions;
