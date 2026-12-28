import type { APIRoute } from "astro";
import { removeContribution } from "../../../../../server/contributions";
import { failure } from "../../../../../server/http";
import { openWith } from "../../../../../server/viejos";

export const prerender = false;

export const DELETE: APIRoute = async ({ params, request }) => {
  const viejo = await openWith("owner_code", params.id, request);
  if (viejo instanceof Response) return viejo;
  const removed = await removeContribution(viejo.id, Number(params.n));
  return removed ? new Response(null, { status: 204 }) : failure(404, "Esa pieza ya no está.");
};
