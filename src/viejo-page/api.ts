import type { Contribution, CreatedViejo, ReportReason } from "../contract";

/** What the server refused, with the text to show. `status` is 0 when there was no connection. */
export class Refused extends Error {
  constructor(
    readonly status: number,
    message: string,
  ) {
    super(message);
  }
}

export async function call<Answer>(method: string, path: string, key?: string, body?: unknown): Promise<Answer> {
  const response = await fetch(`/api${path}`, {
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
  call<CreatedViejo>("POST", "/viejos", undefined, { name, phrase });
export const addPiece = (id: string, key: string, draft: Draft) =>
  call<Contribution>("POST", `/viejos/${id}/contributions`, key, draft);
export const removePiece = (id: string, code: string, n: number) =>
  call<void>("DELETE", `/viejos/${id}/contributions/${n}`, code);
export const renewBuildLink = (id: string, code: string) =>
  call<{ buildUrl: string }>("POST", `/viejos/${id}/build-key`, code);
export const deleteViejo = (id: string, code: string) => call<void>("DELETE", `/viejos/${id}`, code);
export const getPlace = (id: string, code: string) =>
  call<{ placeId: number | null }>("GET", `/viejos/${id}/place`, code);
export const setPlace = (id: string, code: string, placeId: number | null) =>
  call<{ placeId: number | null }>("PUT", `/viejos/${id}/place`, code, { placeId });
export const reportViejo = (id: string, reason: ReportReason) =>
  call<void>("POST", `/viejos/${id}/reports`, undefined, { reason });
