import { existsSync } from "node:fs";
import { expect, it } from "vitest";
import viejo from "../fixtures/family-viejo.json";
import map from "../fixtures/map.json";
import { LAYERS, NICARAGUA_MIDNIGHT, PARTS, type Part, REPEATABLE_PARTS } from "../src/contract";

it("la medianoche es la de Managua", () => {
  const format = new Intl.DateTimeFormat("es-NI", {
    timeZone: "America/Managua",
    dateStyle: "short",
    timeStyle: "medium",
  });
  expect(format.format(NICARAGUA_MIDNIGHT)).toMatch(/^1\/1\/27, 12:00:00/);
  expect(viejo.burnsAt).toBe(NICARAGUA_MIDNIGHT);
});

it("el viejo de ejemplo cumple el contrato", () => {
  expect(viejo.name.length).toBeLessThanOrEqual(24);
  expect(viejo.phrase.length).toBeLessThanOrEqual(100);
  const unique = viejo.contributions.map((c) => c.part as Part).filter((p) => !REPEATABLE_PARTS.includes(p));
  expect(new Set(unique).size).toBe(unique.length);
  for (const { author, part, piece } of viejo.contributions) {
    expect(author.length).toBeLessThanOrEqual(20);
    expect(PARTS).toContain(part);
    if ((LAYERS as readonly string[]).includes(part)) expect(existsSync(`src/pieces/${part}/${piece}.svg`)).toBe(true);
  }
});

it("el mapa de ejemplo tiene los 17 lugares", () => {
  expect(map.map((place) => place.id)).toEqual(Array.from({ length: 17 }, (_, i) => i + 1));
});
