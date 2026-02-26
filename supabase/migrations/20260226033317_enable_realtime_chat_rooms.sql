/*
  # Enable realtime for chat_rooms table

  1. Changes
    - Add chat_rooms table to the supabase_realtime publication
    - This enables the DM inbox to receive live updates when new conversations are created
*/

ALTER PUBLICATION supabase_realtime ADD TABLE chat_rooms;
