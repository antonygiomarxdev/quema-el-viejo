import type { APIRoute } from "astro";
import { failure, jsonIfNew } from "../../../../server/http";
import { deleteViejo, findViejo, openWith } from "../../../../server/viejos";

export const prerender = false;

export const GET: APIRoute = async ({ params, request }) => {
  const viejo = await findViejo(params.id);
  return viejo ? jsonIfNew(request, viejo, 5) : failure(404, "Este viejo no existe, o ya lo borraron.");
};

export const DELETE: APIRoute = async ({ params, request }) => {
  const viejo = await openWith("owner_code", params.id, request);
  if (viejo instanceof Response) return viejo;
  await deleteViejo(viejo.id);
  return new Response(null, { status: 204 });
};
