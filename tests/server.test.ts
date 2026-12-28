import { createTestServer } from "@cloudflare/test-server";
import { afterAll, beforeAll, expect, it } from "vitest";
import config from "../cloudflare.config.ts?raw";
import map from "../fixtures/map.json";
import { scripts } from "../package.json";

// Tests the output of `astro build`, just as Cloudflare will serve it
const server = createTestServer({ workers: [{ projectDir: "./" }] });

beforeAll(async () => {
  await server.listen();
  await server.getWorker("quema-el-viejo").applyD1Migrations("DB");
});

afterAll(() => server.close());

// With two different ids, `pnpm dev` would open a local database with no tables
it("`pnpm dev` migrates the same database that the page opens", () => {
  const id = config.match(/bindings\.d1\(\{[^}]*id: "([^"]+)"/)?.[1];
  expect(id).toBeTruthy();
  expect(scripts["db:local"]).toBe(`cf d1 migrations apply ${id} --local`);
});

it("the server responds", async () => {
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

it("the map comes from the database, with the same places as the sample data", async () => {
  const response = await server.fetch("/api/map");
  expect(await response.json()).toEqual(map.map((place) => ({ ...place, gunpowder: 0 })));
});

it("the landing has the text, logo, countdown and map without waiting for the 3D", async () => {
  const html = await (await server.fetch("/")).text();
  expect(html).toContain("A las doce del 31, revientan todos.");
  expect(html.match(/data-countdown/g)).toHaveLength(2);
  expect(html.match(/class="pin"/g)).toHaveLength(17);
  expect(html).not.toMatch(/https?:\/\/(cdn|fonts)\./);
});

it("the landing and the demo pages are served as files", async () => {
  for (const path of ["/", "/new/", "/demo/pieces/", "/demo/burn/", "/demo/map/"]) {
    const response = await server.fetch(path);
    expect(response.status, path).toBe(200);
    expect(await response.text(), path).toContain("Quemá el Viejo");
  }
});

it("an unknown address shows the help page", async () => {
  const response = await server.fetch("/no-existe");
  expect(response.status).toBe(404);
  expect(await response.text()).toContain("Aquí no hay nada");
});
