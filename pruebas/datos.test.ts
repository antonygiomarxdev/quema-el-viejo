import { existsSync } from "node:fs";
import { expect, it } from "vitest";
import mapa from "../datos-de-prueba/mapa.json";
import viejo from "../datos-de-prueba/viejo-familia.json";
import { CAPAS, MEDIANOCHE_NICARAGUA, PARTES, type Parte, REPETIBLES } from "../src/contrato";

it("la medianoche es la de Managua", () => {
  const hora = new Intl.DateTimeFormat("es-NI", {
    timeZone: "America/Managua",
    dateStyle: "short",
    timeStyle: "medium",
  });
  expect(hora.format(MEDIANOCHE_NICARAGUA)).toMatch(/^1\/1\/27, 12:00:00/);
  expect(viejo.quemaEn).toBe(MEDIANOCHE_NICARAGUA);
});

it("el viejo de ejemplo cumple el contrato", () => {
  expect(viejo.nombre.length).toBeLessThanOrEqual(24);
  expect(viejo.frase.length).toBeLessThanOrEqual(100);
  const unicas = viejo.aportes.map((a) => a.parte as Parte).filter((p) => !REPETIBLES.includes(p));
  expect(new Set(unicas).size).toBe(unicas.length);
  for (const { quien, parte, pieza } of viejo.aportes) {
    expect(quien.length).toBeLessThanOrEqual(20);
    expect(PARTES).toContain(parte);
    if ((CAPAS as readonly string[]).includes(parte)) expect(existsSync(`src/piezas/${parte}/${pieza}.svg`)).toBe(true);
  }
});

it("el mapa de ejemplo tiene los 17 lugares", () => {
  expect(mapa.map((lugar) => lugar.id)).toEqual(Array.from({ length: 17 }, (_, i) => i + 1));
});
