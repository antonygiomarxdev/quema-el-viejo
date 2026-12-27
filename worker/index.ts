import { Hono } from "hono";
import { MEDIANOCHE_NICARAGUA, type PuntoMapa } from "../src/contrato";

export interface Entorno {
  BASE: D1Database;
}

const app = new Hono<{ Bindings: Entorno }>();

app.get("/api/salud", (c) => c.json({ bien: true }));

app.get("/api/mapa", async (c) => {
  const { results } = await c.env.BASE.prepare("SELECT id, nombre, polvora FROM lugares ORDER BY id").all<
    Pick<PuntoMapa, "id" | "nombre" | "polvora">
  >();
  c.header("Cache-Control", "public, max-age=30");
  return c.json(results.map((lugar): PuntoMapa => ({ ...lugar, quemaEn: MEDIANOCHE_NICARAGUA })));
});

export default app;
