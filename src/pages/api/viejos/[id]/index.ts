import type { APIRoute } from "astro";
import { json } from "../../../../server/http";
import { deleteViejo, findViejo, openWith, whyNotSeen } from "../../../../server/viejos";

export const prerender = false;

export const GET: APIRoute = async ({ params }) => {
  const viejo = await findViejo(params.id);
  return viejo ? json(viejo, { maxAge: 5 }) : whyNotSeen(params.id);
};

export const DELETE: APIRoute = async ({ params, request }) => {
  const viejo = await openWith("owner_code", params.id, request);
  if (viejo instanceof Response) return viejo;
  await deleteViejo(viejo.id);
  return new Response(null, { status: 204 });
};
