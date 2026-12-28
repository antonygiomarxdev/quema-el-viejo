import type { APIRoute } from "astro";
import { failure, readBody } from "../../../server/http";
import { hide, keep, onlyModerators } from "../../../server/moderation";

export const prerender = false;

export const PUT: APIRoute = async ({ params, request }) => {
  const stranger = await onlyModerators(request);
  if (stranger) return stranger;
  const body = await readBody(request);
  if (body instanceof Response) return body;
  if (typeof body.hidden !== "boolean") return failure(400, "Falta decir si se oculta.");
  const id = params.id ?? "";
  const done = await (body.hidden ? hide(id) : keep(id));
  return done ? new Response(null, { status: 204 }) : failure(404, "Este viejo ya lo borraron.");
};
