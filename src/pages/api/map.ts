import { env } from "cloudflare:workers";
import type { APIRoute } from "astro";
import { type MapPoint, NICARAGUA_MIDNIGHT } from "../../contract";

export const prerender = false;

export const GET: APIRoute = async () => {
  const { results } = await env.DB.prepare("SELECT id, name, gunpowder FROM places ORDER BY id").all<
    Pick<MapPoint, "id" | "name" | "gunpowder">
  >();
  const points = results.map((place): MapPoint => ({ ...place, burnsAt: NICARAGUA_MIDNIGHT }));
  return Response.json(points, { headers: { "Cache-Control": "public, max-age=30" } });
};
