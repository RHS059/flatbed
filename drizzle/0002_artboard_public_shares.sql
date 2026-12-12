CREATE TABLE artboard_public_shares (
  artboard_id TEXT PRIMARY KEY REFERENCES artboards(id),
  share_key TEXT NOT NULL UNIQUE,
  payload TEXT NOT NULL,
  published_at INTEGER NOT NULL
);
