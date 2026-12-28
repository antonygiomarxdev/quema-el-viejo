import type { APIRoute } from "astro";
import { json } from "../../../server/http";
import { onlyModerators, reportedViejos } from "../../../server/moderation";

export const prerender = false;

export const GET: APIRoute = async ({ request }) => (await onlyModerators(request)) ?? json(await reportedViejos());
