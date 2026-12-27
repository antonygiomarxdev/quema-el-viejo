import { Hono } from "hono";
import { type MapPoint, NICARAGUA_MIDNIGHT } from "../src/contract";

export interface Env {
  DB: D1Database;
}

const app = new Hono<{ Bindings: Env }>();

app.get("/api/health", (c) => c.json({ ok: true }));

app.get("/api/map", async (c) => {
  const { results } = await c.env.DB.prepare("SELECT id, name, gunpowder FROM places ORDER BY id").all<
    Pick<MapPoint, "id" | "name" | "gunpowder">
  >();
  c.header("Cache-Control", "public, max-age=30");
  return c.json(results.map((place): MapPoint => ({ ...place, burnsAt: NICARAGUA_MIDNIGHT })));
});

export default app;
