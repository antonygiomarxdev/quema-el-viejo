import type { APIRoute } from "astro";
import type { Contribution } from "../../../../../contract";
import { addContribution, readContribution, whyNot } from "../../../../../server/contributions";
import { failure, json, readBody } from "../../../../../server/http";
import { tooMany } from "../../../../../server/limits";
import { hasBurned, isFuseLit, openWith } from "../../../../../server/viejos";

export const prerender = false;

export const POST: APIRoute = async ({ params, request }) => {
  const busy = await tooMany("BUILD_LIMIT", request);
  if (busy) return busy;
  const viejo = await openWith("build_key", params.id, request);
  if (viejo instanceof Response) return viejo;
  if (hasBurned(viejo.burnsAt)) return failure(409, "Este viejo ya se quemó.");
  if (isFuseLit(viejo.burnsAt)) return failure(409, "Ya se encendió la mecha. Nadie le puede poner nada más.");

  const body = await readBody(request);
  if (body instanceof Response) return body;
  const contribution = readContribution(body);
  if (typeof contribution === "string") return failure(400, contribution);

  const n = await addContribution(viejo.id, contribution);
  if (n === null) return failure(409, await whyNot(viejo.id, contribution));
  const { author, part, piece } = contribution;
  return json({ n, author, part, piece } satisfies Contribution, { status: 201 });
};
