-- A viejo, with no accounts: the id is the view link.
-- Only the SHA-256 of the other two keys is stored, so reading the database is not enough to change a viejo.
CREATE TABLE viejos (
  id TEXT PRIMARY KEY,
  name TEXT NOT NULL CHECK (length(name) BETWEEN 1 AND 24),
  phrase TEXT CHECK (length(phrase) BETWEEN 1 AND 100),
  burns_at INTEGER NOT NULL, -- milliseconds, UTC
  build_key_hash TEXT NOT NULL,
  owner_code_hash TEXT NOT NULL
) STRICT;
