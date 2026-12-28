import type { APIRoute } from "astro";

// The viejos are not blocked here: a crawler has to open the page to read that it must not list it, and chats
// need to reach it to show its preview
export const GET: APIRoute = ({ site }) =>
  new Response(`User-agent: *\nDisallow: /api/\n\nSitemap: ${new URL("/sitemap.xml", site)}\n`);
