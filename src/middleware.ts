import { defineMiddleware } from "astro:middleware";

const PRIVATE_HEADERS = {
  // Out of search engines, even if someone posts the link
  "X-Robots-Tag": "noindex, nofollow",
  // Leaving for another site never leaks the link of the viejo
  "Referrer-Policy": "no-referrer",
  "X-Content-Type-Options": "nosniff",
  // Second safeguard, on top of escaping text: only code from this site runs
  "Content-Security-Policy": "script-src 'self'; object-src 'none'; base-uri 'none'; frame-ancestors 'none'",
};

/** Protects what is rendered on demand: the viejo pages and the API. */
export const onRequest = defineMiddleware(async (context, next) => {
  const response = await next();
  if (!context.isPrerendered) {
    for (const [header, value] of Object.entries(PRIVATE_HEADERS)) response.headers.set(header, value);
  }
  return response;
});
