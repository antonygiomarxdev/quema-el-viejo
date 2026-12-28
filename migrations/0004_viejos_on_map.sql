-- Being on the map is opt-in: without a place, the viejo counts for no department.
ALTER TABLE viejos ADD COLUMN place_id INTEGER REFERENCES places(id);

-- Triggers keep `places.gunpowder` up to date, so loading the map never scans the viejos.
CREATE TRIGGER gunpowder_added AFTER INSERT ON contributions WHEN NEW.part = 'gunpowder'
BEGIN
  UPDATE places SET gunpowder = gunpowder + 1 WHERE id = (SELECT place_id FROM viejos WHERE id = NEW.viejo_id);
END;

CREATE TRIGGER gunpowder_removed AFTER DELETE ON contributions WHEN OLD.part = 'gunpowder'
BEGIN
  UPDATE places SET gunpowder = gunpowder - 1 WHERE id = (SELECT place_id FROM viejos WHERE id = OLD.viejo_id);
END;

CREATE TRIGGER viejo_moved AFTER UPDATE OF place_id ON viejos
BEGIN
  UPDATE places SET gunpowder = gunpowder - (
    SELECT count(*) FROM contributions WHERE viejo_id = OLD.id AND part = 'gunpowder'
  ) WHERE id = OLD.place_id;
  UPDATE places SET gunpowder = gunpowder + (
    SELECT count(*) FROM contributions WHERE viejo_id = NEW.id AND part = 'gunpowder'
  ) WHERE id = NEW.place_id;
END;

-- Before the delete, because afterwards its place is gone
CREATE TRIGGER viejo_deleted BEFORE DELETE ON viejos
BEGIN
  UPDATE places SET gunpowder = gunpowder - (
    SELECT count(*) FROM contributions WHERE viejo_id = OLD.id AND part = 'gunpowder'
  ) WHERE id = OLD.place_id;
END;
