CREATE TABLE IF NOT EXISTS auth_passwords (
  username TEXT PRIMARY KEY CHECK (username IN ('admin','writer','staff')),
  salt TEXT NOT NULL,
  password_hash TEXT NOT NULL,
  updated_at TEXT NOT NULL DEFAULT (datetime('now'))
);
