import type { APIRoute } from "astro";
import { failure, json, readBody } from "../../../../server/http";
import { moveTo, openWith, placeOf } from "../../../../server/viejos";

export const prerender = false;

export const GET: APIRoute = async ({ params, request }) => {
  const viejo = await openWith("owner_code", params.id, request);
  if (viejo instanceof Response) return viejo;
  return json({ placeId: await placeOf(viejo.id) });
};

export const PUT: APIRoute = async ({ params, request }) => {
  const viejo = await openWith("owner_code", params.id, request);
  if (viejo instanceof Response) return viejo;
  const body = await readBody(request);
  if (body instanceof Response) return body;
  const { placeId } = body;
  const valid = placeId === null || Number.isInteger(placeId);
  if (!valid || !(await moveTo(viejo.id, placeId as number | null))) return failure(400, "Ese lugar no existe.");
  return json({ placeId });
};
