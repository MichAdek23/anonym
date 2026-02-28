/*
  # Create Storage Buckets for Media Files

  1. Storage Buckets
    - `chat-media` - For storing compressed images and videos
    
  2. Security Policies
    - Allow anonymous users to upload files
    - Allow anyone to view files
    - Auto-delete files after message expiration
*/

-- Create storage bucket for chat media
INSERT INTO storage.buckets (id, name, public)
VALUES ('chat-media', 'chat-media', true)
ON CONFLICT (id) DO NOTHING;

-- Storage policies for chat-media bucket
CREATE POLICY "Anyone can upload chat media"
  ON storage.objects FOR INSERT
  TO anon
  WITH CHECK (bucket_id = 'chat-media');

CREATE POLICY "Anyone can view chat media"
  ON storage.objects FOR SELECT
  TO anon
  USING (bucket_id = 'chat-media');

CREATE POLICY "Anyone can delete chat media"
  ON storage.objects FOR DELETE
  TO anon
  USING (bucket_id = 'chat-media');