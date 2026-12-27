CREATE TABLE IF NOT EXISTS developer_accounts (
  account_id TEXT PRIMARY KEY NOT NULL,
  session_hash TEXT UNIQUE,
  expires_at INTEGER
);
