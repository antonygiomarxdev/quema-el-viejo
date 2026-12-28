import { createTestServer } from "@cloudflare/test-server";
import { afterAll, beforeAll, expect, it } from "vitest";
import map from "../fixtures/map.json";

// Prueba lo que sale de `astro build`, igual que lo va a servir Cloudflare
const server = createTestServer({ workers: [{ projectDir: "./" }] });

beforeAll(async () => {
  await server.listen();
  await server.getWorker("quema-el-viejo").applyD1Migrations("DB");
});

afterAll(() => server.close());

it("el servidor responde", async () => {
  const response = await server.fetch("/api/health");
  expect(await response.json()).toEqual({ ok: true });
});

it("serves its own time and lets nobody cache it", async () => {
  const before = Date.now();
  const response = await server.fetch("/api/time");
  const time = await response.json();
  expect(time).toBeGreaterThanOrEqual(before - 1000);
  expect(time).toBeLessThanOrEqual(Date.now() + 1000);
  expect(response.headers.get("Cache-Control")).toBe("no-store");
});

it("el mapa sale de la base, con los mismos lugares que los datos de prueba", async () => {
  const response = await server.fetch("/api/map");
  expect(await response.json()).toEqual(map.map((place) => ({ ...place, gunpowder: 0 })));
});

it("la portada ya trae el texto, el logo, la cuenta y el mapa, sin esperar al 3D", async () => {
  const html = await (await server.fetch("/")).text();
  expect(html).toContain("A las doce del 31, revientan todos.");
  expect(html.match(/data-countdown/g)).toHaveLength(2);
  expect(html.match(/class="pin"/g)).toHaveLength(17);
  expect(html).not.toMatch(/https?:\/\/(cdn|fonts)\./);
});

it("la portada y las páginas de prueba salen como archivos", async () => {
  for (const path of ["/", "/new/", "/demo/pieces/", "/demo/burn/", "/demo/map/"]) {
    const response = await server.fetch(path);
    expect(response.status, path).toBe(200);
    expect(await response.text(), path).toContain("Quemá el Viejo");
  }
});

it("una dirección que no existe muestra la página de ayuda", async () => {
  const response = await server.fetch("/no-existe");
  expect(response.status).toBe(404);
  expect(await response.text()).toContain("Aquí no hay nada");
});
