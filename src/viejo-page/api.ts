import type { Contribution, CreatedViejo } from "../contract";

/** What the server refused, with the text to show. `status` is 0 when there was no connection. */
export class Refused extends Error {
  constructor(
    readonly status: number,
    message: string,
  ) {
    super(message);
  }
}

async function call<Answer>(method: string, path: string, key?: string, body?: unknown): Promise<Answer> {
  const response = await fetch(`/api/viejos${path}`, {
    method,
    headers: {
      ...(key && { Authorization: `Bearer ${key}` }),
      ...(body !== undefined && { "Content-Type": "application/json" }),
    },
    ...(body !== undefined && { body: JSON.stringify(body) }),
  }).catch(() => null);
  if (!response) throw new Refused(0, "No hay señal. Probá otra vez.");
  if (response.status === 204) return undefined as Answer;
  const answer: unknown = await response.json().catch(() => null);
  if (response.ok && answer) return answer as Answer;
  throw new Refused(response.status, (answer as { error?: string } | null)?.error ?? "Algo falló. Probá otra vez.");
}

export type Draft = Omit<Contribution, "n">;

export const createViejo = (name: string, phrase: string) =>
  call<CreatedViejo>("POST", "", undefined, { name, phrase });
export const addPiece = (id: string, key: string, draft: Draft) =>
  call<Contribution>("POST", `/${id}/contributions`, key, draft);
export const removePiece = (id: string, code: string, n: number) =>
  call<void>("DELETE", `/${id}/contributions/${n}`, code);
export const renewBuildLink = (id: string, code: string) =>
  call<{ buildUrl: string }>("POST", `/${id}/build-key`, code);
export const deleteViejo = (id: string, code: string) => call<void>("DELETE", `/${id}`, code);
export const getPlace = (id: string, code: string) => call<{ placeId: number | null }>("GET", `/${id}/place`, code);
export const setPlace = (id: string, code: string, placeId: number | null) =>
  call<{ placeId: number | null }>("PUT", `/${id}/place`, code, { placeId });
