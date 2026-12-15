-- Failed-secret throttle for /api/capsules/:slug (CWE-307).
-- One row per (slug, ip_hash, kind): kind = 'pin' (recipient X-Capsule-Pin) or 'edit' (X-Edit-Token).
-- After 5 failures inside a 15-minute window the pair is locked until locked_until (even a correct
-- secret is refused with 429 + Retry-After). A successful check deletes the row.
CREATE TABLE IF NOT EXISTS pin_attempts (
  slug TEXT NOT NULL,
  ip_hash TEXT NOT NULL,
  kind TEXT NOT NULL CHECK (kind IN ('pin', 'edit')),
  failures INTEGER NOT NULL DEFAULT 0,
  window_start TEXT NOT NULL,
  locked_until TEXT,
  PRIMARY KEY (slug, ip_hash, kind)
);
CREATE INDEX IF NOT EXISTS idx_pin_attempts_window ON pin_attempts(window_start);
