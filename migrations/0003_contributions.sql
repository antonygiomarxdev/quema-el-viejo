-- A viejo is the sum of its contributions: nobody edits the whole thing.
CREATE TABLE contributions (
  n INTEGER PRIMARY KEY AUTOINCREMENT, -- never reused, so nobody removes one piece thinking it is another
  viejo_id TEXT NOT NULL REFERENCES viejos(id) ON DELETE CASCADE,
  author TEXT NOT NULL CHECK (length(author) BETWEEN 1 AND 20),
  part TEXT NOT NULL,
  piece TEXT NOT NULL,
  color TEXT,
  text TEXT CHECK (length(text) BETWEEN 1 AND 34),
  message TEXT CHECK (length(message) BETWEEN 1 AND 60)
) STRICT;

CREATE INDEX contributions_by_viejo ON contributions (viejo_id);

-- When two people add the same part at once, the first one wins. Props add up without repeating, and gunpowder is free.
CREATE UNIQUE INDEX one_piece_per_part ON contributions (viejo_id, part) WHERE part NOT IN ('props', 'gunpowder');
CREATE UNIQUE INDEX one_of_each_prop ON contributions (viejo_id, piece) WHERE part = 'props';
