import type { APIRoute } from "astro";
import { jsonIfNew } from "../../../../server/http";
import { deleteViejo, findViejo, openWith, whyNotSeen } from "../../../../server/viejos";

export const prerender = false;

export const GET: APIRoute = async ({ params, request }) => {
  const viejo = await findViejo(params.id);
  return viejo ? jsonIfNew(request, viejo) : whyNotSeen(params.id);
};

export const DELETE: APIRoute = async ({ params, request }) => {
  // What someone made is theirs to delete, even after a moderator hid it
  const viejo = await openWith("owner_code", params.id, request, { evenHidden: true });
  if (viejo instanceof Response) return viejo;
  await deleteViejo(viejo.id);
  return new Response(null, { status: 204 });
};
