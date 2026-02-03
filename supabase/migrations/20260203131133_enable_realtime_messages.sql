/*
  # Enable Realtime for Messages Table

  1. Changes
    - Enable realtime for messages table to support live message updates
    - This allows clients to receive new messages instantly via websocket subscriptions

  2. Notes
    - This is required for the chat application to work properly
    - Messages will now be broadcast to all subscribed clients when inserted
*/

ALTER PUBLICATION supabase_realtime ADD TABLE messages;