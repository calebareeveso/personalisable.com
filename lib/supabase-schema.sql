-- =============================================================
-- personalisable.com — Dashboard Schema (v2)
-- Run AFTER the initial personalizations table has been created.
-- =============================================================

-- 1. Create the sites table
CREATE TABLE IF NOT EXISTS sites (
  id         UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id    UUID NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
  url        TEXT NOT NULL,
  verified   BOOLEAN NOT NULL DEFAULT false,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- RLS for sites (users can only access their own)
ALTER TABLE sites ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Users can view own sites"
  ON sites FOR SELECT
  USING (auth.uid() = user_id);

CREATE POLICY "Users can insert own sites"
  ON sites FOR INSERT
  WITH CHECK (auth.uid() = user_id);

CREATE POLICY "Users can update own sites"
  ON sites FOR UPDATE
  USING (auth.uid() = user_id);

CREATE POLICY "Users can delete own sites"
  ON sites FOR DELETE
  USING (auth.uid() = user_id);

-- 2. Extend the personalizations table
ALTER TABLE personalizations
  ADD COLUMN IF NOT EXISTS site_id UUID REFERENCES sites(id) ON DELETE SET NULL;

ALTER TABLE personalizations
  ADD COLUMN IF NOT EXISTS visitor_id TEXT;

-- Index for fast lookups by site
CREATE INDEX IF NOT EXISTS idx_personalizations_site_id
  ON personalizations(site_id);

CREATE INDEX IF NOT EXISTS idx_personalizations_site_url
  ON personalizations(site_url);
