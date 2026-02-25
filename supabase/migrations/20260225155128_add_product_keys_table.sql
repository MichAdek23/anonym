/*
  # Add Product Keys System

  Implements a Microsoft-style product key licensing system for premium access.

  1. New Tables
    - `product_keys`
      - `id` (uuid, primary key) - Unique identifier
      - `product_key` (text, unique) - The license key in XXXX-XXXX-XXXX-XXXX format
      - `payment_reference` (text) - Links to the original payment in premium_subscriptions
      - `email` (text) - Email the key was delivered to
      - `activated_device_id` (text, nullable) - Device ID currently using this key
      - `activated_at` (timestamptz, nullable) - When the key was activated on current device
      - `expires_at` (timestamptz) - When the key expires (1 year from purchase)
      - `created_at` (timestamptz) - When the key was generated

  2. Security
    - RLS enabled on `product_keys` table
    - No permissive policies - all access goes through edge functions using service role
    - This prevents key enumeration attacks

  3. Indexes
    - Unique index on product_key for fast lookups
    - Index on email for key recovery
    - Index on activated_device_id for device activation checks
    - Index on payment_reference for linking to payments

  4. Important Notes
    - Keys are valid for 1 year from generation
    - Only one device can be activated per key at a time
    - Users can deactivate and re-activate on a different device
    - Key recovery is done via email lookup through edge function
*/

CREATE TABLE IF NOT EXISTS product_keys (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  product_key text UNIQUE NOT NULL,
  payment_reference text NOT NULL,
  email text NOT NULL,
  activated_device_id text,
  activated_at timestamptz,
  expires_at timestamptz NOT NULL,
  created_at timestamptz DEFAULT now()
);

CREATE INDEX IF NOT EXISTS idx_product_keys_product_key ON product_keys(product_key);
CREATE INDEX IF NOT EXISTS idx_product_keys_email ON product_keys(email);
CREATE INDEX IF NOT EXISTS idx_product_keys_device_id ON product_keys(activated_device_id);
CREATE INDEX IF NOT EXISTS idx_product_keys_payment_reference ON product_keys(payment_reference);

ALTER TABLE product_keys ENABLE ROW LEVEL SECURITY;
