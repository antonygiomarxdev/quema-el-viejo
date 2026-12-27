import { readFileSync } from "node:fs";
import { afterAll, beforeAll, expect, it } from "vitest";
import { getPlatformProxy } from "wrangler";
import mapa from "../datos-de-prueba/mapa.json";
import app from "../worker/index";

type Entorno = Parameters<typeof app.request>[2];
let proxy: Awaited<
  ReturnType<typeof getPlatformProxy<{ BASE: { prepare(sql: string): { run(): Promise<unknown> } } }>>
>;

beforeAll(async () => {
  proxy = await getPlatformProxy({ persist: false });
  const sql = readFileSync("migraciones/0001_lugares.sql", "utf8").replace(/^--.*$/gm, "");
  for (const orden of sql.split(";").filter((s) => s.trim())) await proxy.env.BASE.prepare(orden).run();
});

afterAll(() => proxy.dispose());

it("el servidor responde", async () => {
  const respuesta = await app.request("/api/salud", {}, proxy.env as Entorno);
  expect(await respuesta.json()).toEqual({ bien: true });
});

it("el mapa sale de la base, con los mismos lugares que los datos de prueba", async () => {
  const respuesta = await app.request("/api/mapa", {}, proxy.env as Entorno);
  expect(await respuesta.json()).toEqual(mapa.map((lugar) => ({ ...lugar, polvora: 0 })));
});
