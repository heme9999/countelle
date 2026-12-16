-- Authoring language of a capsule ('en' | 'fr' | 'es') so /c/:slug and /c/:slug/manage render in that language.
-- Existing rows backfill to 'en'. Apply remotely BEFORE deploying the Functions that read/insert `locale`.
ALTER TABLE capsules ADD COLUMN locale TEXT NOT NULL DEFAULT 'en' CHECK (locale IN ('en', 'fr', 'es'));
