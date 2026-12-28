-- Hidden by a moderator: it stops showing everywhere, and nothing is lost if it comes back.
ALTER TABLE viejos ADD COLUMN hidden_at INTEGER; -- milliseconds, UTC
CREATE INDEX hidden_viejos ON viejos (hidden_at) WHERE hidden_at IS NOT NULL;

-- One row per reason, so nobody fills the database by reporting. It never says who did it.
CREATE TABLE reports (
  viejo_id TEXT NOT NULL REFERENCES viejos(id) ON DELETE CASCADE,
  reason TEXT NOT NULL,
  times INTEGER NOT NULL DEFAULT 1,
  last_at INTEGER NOT NULL, -- milliseconds, UTC
  PRIMARY KEY (viejo_id, reason)
) STRICT;

-- The phones that can hide a viejo. Only the SHA-256 of the key of each one, which never leaves that phone.
CREATE TABLE moderators (
  key_hash TEXT PRIMARY KEY CHECK (length(key_hash) = 64),
  name TEXT NOT NULL UNIQUE
) STRICT;

-- Who decided what, and when. The name stays even after that phone loses its permission.
CREATE TABLE decisions (
  n INTEGER PRIMARY KEY AUTOINCREMENT,
  viejo_id TEXT NOT NULL REFERENCES viejos(id) ON DELETE CASCADE,
  hidden INTEGER NOT NULL,
  moderator TEXT NOT NULL,
  decided_at INTEGER NOT NULL -- milliseconds, UTC
) STRICT;
CREATE INDEX decisions_by_viejo ON decisions (viejo_id);

-- A hidden viejo doesn't count on the map either. Same triggers as in 0004, now looking at `hidden_at`.
DROP TRIGGER gunpowder_added;
DROP TRIGGER gunpowder_removed;
DROP TRIGGER viejo_moved;
DROP TRIGGER viejo_deleted;

CREATE TRIGGER gunpowder_added AFTER INSERT ON contributions WHEN NEW.part = 'gunpowder'
BEGIN
  UPDATE places SET gunpowder = gunpowder + 1
  WHERE id = (SELECT place_id FROM viejos WHERE id = NEW.viejo_id AND hidden_at IS NULL);
END;

CREATE TRIGGER gunpowder_removed AFTER DELETE ON contributions WHEN OLD.part = 'gunpowder'
BEGIN
  UPDATE places SET gunpowder = gunpowder - 1
  WHERE id = (SELECT place_id FROM viejos WHERE id = OLD.viejo_id AND hidden_at IS NULL);
END;

CREATE TRIGGER viejo_moved_or_hidden AFTER UPDATE OF place_id, hidden_at ON viejos
BEGIN
  UPDATE places SET gunpowder = gunpowder - (
    SELECT count(*) FROM contributions WHERE viejo_id = OLD.id AND part = 'gunpowder'
  ) WHERE id = OLD.place_id AND OLD.hidden_at IS NULL;
  UPDATE places SET gunpowder = gunpowder + (
    SELECT count(*) FROM contributions WHERE viejo_id = NEW.id AND part = 'gunpowder'
  ) WHERE id = NEW.place_id AND NEW.hidden_at IS NULL;
END;

-- Before the delete, because afterwards its place is gone
CREATE TRIGGER viejo_deleted BEFORE DELETE ON viejos
BEGIN
  UPDATE places SET gunpowder = gunpowder - (
    SELECT count(*) FROM contributions WHERE viejo_id = OLD.id AND part = 'gunpowder'
  ) WHERE id = OLD.place_id AND OLD.hidden_at IS NULL;
END;
