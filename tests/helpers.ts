import { createTestServer } from "@cloudflare/test-server";
import { afterAll, beforeAll } from "vitest";
import type { CreatedViejo } from "../src/contract";

/** Serves the output of `astro build`, with an empty database for each test file. */
export function useServer() {
  const server = createTestServer({ workers: [{ projectDir: "./" }] });
  const worker = () => server.getWorker("quema-el-viejo");

  beforeAll(async () => {
    await server.listen();
    await worker().applyD1Migrations("DB");
  });
  afterAll(() => server.close());

  const send = (method: string, path: string, body?: unknown, key?: string) =>
    server.fetch(path, {
      method,
      headers: {
        ...(body !== undefined && { "Content-Type": "application/json" }),
        ...(key && { Authorization: `Bearer ${key}` }),
      },
      ...(body !== undefined && { body: typeof body === "string" ? body : JSON.stringify(body) }),
    });

  return {
    server,
    send,
    db: async () => (await worker().getEnv<{ DB: D1Database }>()).DB,
    create: async (body: unknown = { name: "Don Chepe" }) => {
      const created = (await (await send("POST", "/api/viejos", body)).json()) as CreatedViejo;
      return { ...created, buildKey: created.buildUrl?.split("#build=")[1] ?? "" };
    },
  };
}
