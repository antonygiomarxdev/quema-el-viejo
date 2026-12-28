import type { APIRoute } from "astro";
import { REPORT_REASONS } from "../../../../contract";
import { failure, readBody } from "../../../../server/http";
import { tooMany } from "../../../../server/limits";
import { addReport } from "../../../../server/moderation";
import { whyNotSeen } from "../../../../server/viejos";

export const prerender = false;

export const POST: APIRoute = async ({ params, request }) => {
  const busy = await tooMany("REPORT_LIMIT", request);
  if (busy) return busy;
  const body = await readBody(request);
  if (body instanceof Response) return body;
  const reason = REPORT_REASONS.find((name) => name === body.reason);
  if (!reason) return failure(400, "Escogé qué tiene.");
  return (await addReport(params.id, reason)) ? new Response(null, { status: 204 }) : whyNotSeen(params.id);
};
