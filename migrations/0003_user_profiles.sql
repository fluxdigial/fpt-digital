CREATE TABLE IF NOT EXISTS user_profiles (
  username TEXT PRIMARY KEY CHECK (username IN ('admin','writer','staff')),
  full_name TEXT NOT NULL,
  email TEXT NOT NULL DEFAULT '',
  phone TEXT NOT NULL DEFAULT ''
);
