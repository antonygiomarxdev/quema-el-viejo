import { env } from "cloudflare:workers";
import type { APIRoute } from "astro";
import { cardOf } from "../../../server/preview";
import { findViejo } from "../../../server/viejos";

export const prerender = false;

/** The picture of a viejo, for the preview of its link. */
export const GET: APIRoute = async ({ params, url }) => {
  const viejo = await findViejo(params.id);
  return viejo ? cardOf(viejo, url.origin, env.ASSETS) : new Response(null, { status: 404 });
};
