import type { APIRoute } from "astro";
import { type CreatedViejo, LIMITS } from "../../../contract";
import { failure, json, readBody } from "../../../server/http";
import { tooMany } from "../../../server/limits";
import { buildUrl, viewUrl } from "../../../server/links";
import { cleanText } from "../../../server/text";
import { createViejo } from "../../../server/viejos";

export const prerender = false;

export const POST: APIRoute = async ({ request, url }) => {
  const busy = await tooMany("CREATE_LIMIT", request);
  if (busy) return busy;
  const body = await readBody(request);
  if (body instanceof Response) return body;

  const name = cleanText(body.name, LIMITS.name);
  if (!name) return failure(400, `Ponele un nombre de hasta ${LIMITS.name} letras.`);
  const phrase = cleanText(body.phrase ?? "", LIMITS.phrase);
  if (phrase === null) return failure(400, `La frase puede tener hasta ${LIMITS.phrase} letras.`);

  const { id, buildKey, ownerCode } = await createViejo(name, phrase || null);
  const created: CreatedViejo = {
    id,
    viewUrl: viewUrl(url, id),
    buildUrl: buildUrl(url, id, buildKey),
    ownerCode,
  };
  return json(created, { status: 201 });
};
