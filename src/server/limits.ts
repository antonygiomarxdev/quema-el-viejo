import { env } from "cloudflare:workers";
import { failure } from "./http";

/**
 * Where a request comes from. In IPv6 half the address is enough, because the other half keeps changing.
 * It is never stored: Cloudflare uses it to count for one minute.
 */
function visitor(request: Request): string {
  const ip = request.headers.get("cf-connecting-ip") ?? "";
  return ip.includes(":") ? (ip.split("::")[0] ?? "").split(":").slice(0, 4).join(":") : ip;
}

/** Stops whoever sends too much in a minute. The limits live in cloudflare.config.ts. */
export async function tooMany(
  limit: "CREATE_LIMIT" | "BUILD_LIMIT" | "REPORT_LIMIT",
  request: Request,
): Promise<Response | null> {
  const { success } = await env[limit].limit({ key: visitor(request) });
  if (success) return null;
  const response = failure(429, "Hay mucha gente a la vez. Probá otra vez en un minuto.");
  response.headers.set("Retry-After", "60");
  return response;
}
