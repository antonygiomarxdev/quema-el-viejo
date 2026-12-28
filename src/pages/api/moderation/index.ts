import type { APIRoute } from "astro";
import type { Moderation } from "../../../contract";
import { json } from "../../../server/http";
import { lastDecisions, moderatorOf, reportedViejos } from "../../../server/moderation";

export const prerender = false;

export const GET: APIRoute = async ({ request }) => {
  const moderator = await moderatorOf(request);
  if (moderator instanceof Response) return moderator;
  const [viejos, decisions] = await Promise.all([reportedViejos(), lastDecisions()]);
  return json({ viejos, decisions } satisfies Moderation);
};
