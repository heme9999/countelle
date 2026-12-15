CREATE TABLE IF NOT EXISTS capsules (
  slug TEXT PRIMARY KEY,
  edit_token_hash TEXT NOT NULL,
  sender_name TEXT NOT NULL,
  recipient_name TEXT NOT NULL,
  duration INTEGER NOT NULL CHECK (duration IN (3, 7, 14)),
  start_date TEXT NOT NULL,
  theme TEXT NOT NULL DEFAULT 'classic-cream',
  is_paid INTEGER NOT NULL DEFAULT 0,
  creem_order_id TEXT,
  owner_email TEXT,
  pin_hash TEXT,
  days_json TEXT NOT NULL,
  created_ip_hash TEXT,
  created_at TEXT NOT NULL,
  updated_at TEXT NOT NULL,
  expires_at TEXT NOT NULL
);
CREATE INDEX IF NOT EXISTS idx_capsules_expires_at ON capsules(expires_at);
CREATE INDEX IF NOT EXISTS idx_capsules_ip_created ON capsules(created_ip_hash, created_at);
