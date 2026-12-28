import { env } from "cloudflare:workers";
import type { APIRoute } from "astro";
import { json } from "../server/http";
import { openWith } from "../server/viejos";

export const prerender = false;

/** Time to open him on other phones and add one last thing: two minutes before midnight nothing else fits. */
const REHEARSAL_MS = 3 * 60_000;

/** Moves the midnight of one viejo to a few minutes from now. Only astro.config.ts adds this route, and only to the preview. */
export const PUT: APIRoute = async ({ params, request }) => {
  const viejo = await openWith("owner_code", params.id, request);
  if (viejo instanceof Response) return viejo;
  const burnsAt = Date.now() + REHEARSAL_MS;
  await env.DB.prepare("UPDATE viejos SET burns_at = ? WHERE id = ?").bind(burnsAt, viejo.id).run();
  return json({ burnsAt });
};
