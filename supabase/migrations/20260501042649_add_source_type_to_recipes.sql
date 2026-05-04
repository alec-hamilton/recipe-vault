ALTER TABLE recipes
  ADD COLUMN source_type text NOT NULL DEFAULT 'url'
  CHECK (source_type IN ('url', 'photo', 'manual'));
