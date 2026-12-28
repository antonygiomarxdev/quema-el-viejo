import type { APIRoute } from "astro";
import { json } from "../../../../server/http";
import { buildUrl } from "../../../../server/links";
import { openWith, renewBuildKey } from "../../../../server/viejos";

export const prerender = false;

export const POST: APIRoute = async ({ params, request, url }) => {
  const viejo = await openWith("owner_code", params.id, request);
  if (viejo instanceof Response) return viejo;
  return json({ buildUrl: buildUrl(url, viejo.id, await renewBuildKey(viejo.id)) }, { status: 201 });
};
