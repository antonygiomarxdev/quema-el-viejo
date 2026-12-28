const MAX_BODY = 4096; // bytes: more than the longest contribution needs

/** Responds with JSON. Without `maxAge`, nobody keeps a copy. */
export const json = (data: unknown, { status = 200, maxAge = 0 } = {}) =>
  Response.json(data, {
    status,
    headers: { "Cache-Control": maxAge ? `public, max-age=${maxAge}` : "no-store" },
  });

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
