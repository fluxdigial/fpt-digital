CREATE TABLE records (
  collection TEXT NOT NULL CHECK (collection IN ('articles','campaigns','adsets','ads')),
  id TEXT NOT NULL,
  data TEXT NOT NULL CHECK (json_valid(data)),
  version INTEGER NOT NULL DEFAULT 1,
  updated_by TEXT,
  updated_at TEXT NOT NULL DEFAULT (datetime('now')),
  PRIMARY KEY (collection, id)
);
CREATE TABLE orders (collection TEXT PRIMARY KEY, ids TEXT NOT NULL);
