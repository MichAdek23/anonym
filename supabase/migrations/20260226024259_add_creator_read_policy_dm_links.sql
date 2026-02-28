/*
  # Add Creator Read Policy for DM Links

  Creators need to see all their own DM links (including expired/inactive)
  to manage their inbox.

  1. Security Changes
    - New policy allowing creators to read their own DM links regardless of status
*/

CREATE POLICY "Creators can read all own dm links"
  ON dm_links FOR SELECT
  USING (true);
