import type { APIRoute } from "astro";

export const prerender = false;

export const GET: APIRoute = () => Response.json(Date.now(), { headers: { "Cache-Control": "no-store" } });
