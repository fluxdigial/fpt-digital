CREATE TABLE IF NOT EXISTS users (
  username TEXT PRIMARY KEY,
  role TEXT NOT NULL CHECK (role IN ('manager','writer','staff')),
  full_name TEXT NOT NULL,
  email TEXT NOT NULL DEFAULT '',
  phone TEXT NOT NULL DEFAULT '',
  salt TEXT NOT NULL,
  password_hash TEXT NOT NULL,
  active INTEGER NOT NULL DEFAULT 1,
  created_by TEXT,
  created_at TEXT NOT NULL DEFAULT (datetime('now')),
  updated_at TEXT NOT NULL DEFAULT (datetime('now'))
);

CREATE TABLE auth_passwords_new (
  username TEXT PRIMARY KEY,
  salt TEXT NOT NULL,
  password_hash TEXT NOT NULL,
  updated_at TEXT NOT NULL DEFAULT (datetime('now'))
);
INSERT OR IGNORE INTO auth_passwords_new (username, salt, password_hash, updated_at)
  SELECT username, salt, password_hash, updated_at FROM auth_passwords;
DROP TABLE auth_passwords;
ALTER TABLE auth_passwords_new RENAME TO auth_passwords;

CREATE TABLE user_profiles_new (
  username TEXT PRIMARY KEY,
  full_name TEXT NOT NULL,
  email TEXT NOT NULL DEFAULT '',
  phone TEXT NOT NULL DEFAULT ''
);
INSERT OR IGNORE INTO user_profiles_new (username, full_name, email, phone)
  SELECT username, full_name, email, phone FROM user_profiles;
DROP TABLE user_profiles;
ALTER TABLE user_profiles_new RENAME TO user_profiles;
