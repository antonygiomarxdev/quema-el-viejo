-- Los 15 departamentos y las 2 regiones de Nicaragua. El número es el mismo de docs/contract.md.
CREATE TABLE places (
  id INTEGER PRIMARY KEY,
  name TEXT NOT NULL,
  country TEXT NOT NULL,
  time_zone TEXT NOT NULL,
  gunpowder INTEGER NOT NULL DEFAULT 0
);

INSERT INTO places (id, name, country, time_zone) VALUES
  (1, 'Boaco', 'NI', 'America/Managua'),
  (2, 'Carazo', 'NI', 'America/Managua'),
  (3, 'Chinandega', 'NI', 'America/Managua'),
  (4, 'Chontales', 'NI', 'America/Managua'),
  (5, 'Estelí', 'NI', 'America/Managua'),
  (6, 'Granada', 'NI', 'America/Managua'),
  (7, 'Jinotega', 'NI', 'America/Managua'),
  (8, 'León', 'NI', 'America/Managua'),
  (9, 'Madriz', 'NI', 'America/Managua'),
  (10, 'Managua', 'NI', 'America/Managua'),
  (11, 'Masaya', 'NI', 'America/Managua'),
  (12, 'Matagalpa', 'NI', 'America/Managua'),
  (13, 'Nueva Segovia', 'NI', 'America/Managua'),
  (14, 'Río San Juan', 'NI', 'America/Managua'),
  (15, 'Rivas', 'NI', 'America/Managua'),
  (16, 'Costa Caribe Norte', 'NI', 'America/Managua'),
  (17, 'Costa Caribe Sur', 'NI', 'America/Managua');
