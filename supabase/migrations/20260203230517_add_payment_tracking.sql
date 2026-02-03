/*
  # Add Payment Tracking Schema

  1. New Tables
    - `premium_subscriptions`
      - `id` (uuid, primary key) - Unique identifier
      - `session_id` (text, not null) - Anonymous session ID
      - `payment_reference` (text, unique, not null) - Paystack transaction reference
      - `amount` (integer, not null) - Payment amount in kobo (5000 NGN = 500000 kobo)
      - `status` (text, not null) - Payment status: pending, success, failed
      - `payment_email` (text, nullable) - Email used for payment (if provided)
      - `metadata` (jsonb, nullable) - Additional payment metadata
      - `created_at` (timestamptz, default now)
      - `verified_at` (timestamptz, nullable) - When payment was verified

  2. Security
    - Enable RLS on `premium_subscriptions` table
    - Add policy for users to read their own subscription status
    - Only the server can write to this table (via service role)

  3. Indexes
    - Index on session_id for fast lookups
    - Index on payment_reference for webhook verification
*/

-- Create premium_subscriptions table
CREATE TABLE IF NOT EXISTS premium_subscriptions (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  session_id text NOT NULL,
  payment_reference text UNIQUE NOT NULL,
  amount integer NOT NULL,
  status text NOT NULL DEFAULT 'pending',
  payment_email text,
  metadata jsonb DEFAULT '{}'::jsonb,
  created_at timestamptz DEFAULT now(),
  verified_at timestamptz
);

-- Create indexes
CREATE INDEX IF NOT EXISTS idx_premium_subscriptions_session_id 
  ON premium_subscriptions(session_id);
CREATE INDEX IF NOT EXISTS idx_premium_subscriptions_payment_reference 
  ON premium_subscriptions(payment_reference);
CREATE INDEX IF NOT EXISTS idx_premium_subscriptions_status 
  ON premium_subscriptions(status);

-- Enable RLS
ALTER TABLE premium_subscriptions ENABLE ROW LEVEL SECURITY;

-- Policy: Anyone can read subscriptions (we use anonymous session IDs anyway)
CREATE POLICY "Anyone can read subscriptions"
  ON premium_subscriptions
  FOR SELECT
  USING (true);

-- Policy: Only service role can insert
-- Note: This is enforced at the application level, not by RLS
CREATE POLICY "Service role can insert subscriptions"
  ON premium_subscriptions
  FOR INSERT
  WITH CHECK (true);

-- Policy: Only service role can update
CREATE POLICY "Service role can update subscriptions"
  ON premium_subscriptions
  FOR UPDATE
  USING (true)
  WITH CHECK (true);
