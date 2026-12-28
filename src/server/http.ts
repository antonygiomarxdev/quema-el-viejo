const MAX_BODY = 4096; // bytes: more than the longest contribution needs

/** Responds with JSON that nobody keeps. */
export const json = (data: unknown, { status = 200 } = {}) =>
  Response.json(data, { status, headers: { "Cache-Control": "no-store" } });

/**
 * Responds with JSON, or with an empty 304 when the browser already has that same answer.
 * Browsers do their half alone: they send back the tag and hand their copy to the page. They always ask first, so
 * nobody goes on seeing what was hidden or deleted.
 */
export async function jsonIfNew(request: Request, data: unknown) {
  const response = Response.json(data, { headers: { "Cache-Control": "no-cache" } });
  const hash = await crypto.subtle.digest("SHA-256", await response.clone().arrayBuffer());
  // Weak, because Cloudflare compresses the answer on its way out
  const tag = `W/"${btoa(String.fromCharCode(...new Uint8Array(hash, 0, 12)))}"`;
  response.headers.set("ETag", tag);
  if (request.headers.get("if-none-match") !== tag) return response;
  return new Response(null, { status: 304, headers: response.headers });
}

/** An error with the text people will read. */
export const failure = (status: number, error: string) => json({ error }, { status });

/**
 * Reads the body of a request, or returns the error response.
 * Requiring JSON also stops another site from posting a form on behalf of its visitors.
 */
export async function readBody(request: Request): Promise<Record<string, unknown> | Response> {
  if (!request.headers.get("content-type")?.startsWith("application/json")) {
    return failure(415, "El pedido tiene que ir en JSON.");
  }
  const length = Number(request.headers.get("content-length"));
  if (!(length > 0 && length <= MAX_BODY)) return failure(413, "El pedido viene vacío o es muy grande.");
  const body: unknown = await request.json().catch(() => null);
  if (!body || typeof body !== "object") return failure(400, "El pedido no se entiende.");
  return body as Record<string, unknown>;
}
