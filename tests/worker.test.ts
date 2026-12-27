import { readFileSync } from "node:fs";
import { afterAll, beforeAll, expect, it } from "vitest";
import { getPlatformProxy } from "wrangler";
import map from "../fixtures/map.json";
import app from "../worker/index";

type Env = Parameters<typeof app.request>[2];
let proxy: Awaited<ReturnType<typeof getPlatformProxy<{ DB: { prepare(sql: string): { run(): Promise<unknown> } } }>>>;

beforeAll(async () => {
  proxy = await getPlatformProxy({ persist: false });
  const sql = readFileSync("migrations/0001_places.sql", "utf8").replace(/^--.*$/gm, "");
  for (const statement of sql.split(";").filter((s) => s.trim())) await proxy.env.DB.prepare(statement).run();
});

afterAll(() => proxy.dispose());

it("el servidor responde", async () => {
  const response = await app.request("/api/health", {}, proxy.env as Env);
  expect(await response.json()).toEqual({ ok: true });
});

it("el mapa sale de la base, con los mismos lugares que los datos de prueba", async () => {
  const response = await app.request("/api/map", {}, proxy.env as Env);
  expect(await response.json()).toEqual(map.map((place) => ({ ...place, gunpowder: 0 })));
});
