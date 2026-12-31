import { readdirSync } from "node:fs";
import { createTestServer } from "@cloudflare/test-server";
import { afterAll, beforeAll } from "vitest";
import { siteOf } from "../sites";
import type { CreatedViejo } from "../src/contract";

/** Every file under a folder, always with `/`: Windows lists them with `\\`. */
export const filesIn = (folder: string) =>
  readdirSync(folder, { recursive: true, encoding: "utf8" }).map((file) => file.replaceAll("\\", "/"));

/** Serves the output of `astro build`, with an empty database for each test file. */
export function useServer() {
  const server = createTestServer({ workers: [{ projectDir: "./" }] });
  const worker = () => server.getWorker(siteOf(import.meta.env.MODE).worker);

  beforeAll(async () => {
    await server.listen();
    await worker().applyD1Migrations("DB");
  });
  afterAll(() => server.close());

  // Each request comes from a new address, so tests never hit the per-visitor limit
  let visitors = 0;
  const newVisitor = () => `10.0.${visitors >> 8}.${visitors++ & 255}`;

  const send = (method: string, path: string, body?: unknown, key?: string, ip = newVisitor()) =>
    server.fetch(path, {
      method,
      headers: {
        "CF-Connecting-IP": ip,
        ...(body !== undefined && { "Content-Type": "application/json" }),
        ...(key && { Authorization: `Bearer ${key}` }),
      },
      ...(body !== undefined && { body: typeof body === "string" ? body : JSON.stringify(body) }),
    });

  // Cloudflare routes a page opened in a browser differently from a plain request, and tells them apart by this
  const open = (path: string) =>
    server.fetch(path, {
      headers: { Accept: "text/html", "Sec-Fetch-Mode": "navigate", "Sec-Fetch-Dest": "document" },
    });

  return {
    server,
    send,
    open,
    db: async () => (await worker().getEnv<{ DB: D1Database }>()).DB,
    create: async (body: unknown = { name: "Don Chepe" }) => {
      const created = (await (await send("POST", "/api/viejos", body)).json()) as CreatedViejo;
      return { ...created, buildKey: created.buildUrl?.split("#build=")[1] ?? "" };
    },
  };
}
