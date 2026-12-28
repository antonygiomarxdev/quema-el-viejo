import type { APIRoute } from "astro";
import { failure, json, readBody } from "../../../server/http";
import { decide, moderatorOf } from "../../../server/moderation";

export const prerender = false;

export const PUT: APIRoute = async ({ params, request }) => {
  const moderator = await moderatorOf(request);
  if (moderator instanceof Response) return moderator;
  const body = await readBody(request);
  if (body instanceof Response) return body;
  if (typeof body.hidden !== "boolean") return failure(400, "Falta decir si se oculta.");
  const decision = await decide(params.id ?? "", body.hidden, moderator);
  return decision ? json(decision) : failure(404, "Este viejo ya lo borraron.");
};
