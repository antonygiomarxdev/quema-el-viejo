import type { APIRoute } from "astro";
import { failure, json } from "../../../server/http";
import { findViejo } from "../../../server/viejos";

export const prerender = false;

export const GET: APIRoute = async ({ params }) => {
  const viejo = await findViejo(params.id);
  return viejo ? json(viejo, { maxAge: 5 }) : failure(404, "Este viejo no existe, o ya lo borraron.");
};
