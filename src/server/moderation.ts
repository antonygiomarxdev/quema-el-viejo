import { env } from "cloudflare:workers";
import type { ReportedViejo, ReportReason } from "../contract";
import { failure } from "./http";
import { hashKey, isKey } from "./keys";
import { keyIn } from "./viejos";

/** How many come at once: the ones left out show up as these get decided. */
const MOST = 50;

/** Counts a report. It never hides anything: a person decides that. Returns whether that viejo is in sight. */
export async function addReport(id: unknown, reason: ReportReason): Promise<boolean> {
  if (!isKey(id)) return false;
  const { meta } = await env.DB.prepare(
    `INSERT INTO reports (viejo_id, reason, last_at)
     SELECT id, ?2, ?3 FROM viejos WHERE id = ?1 AND hidden_at IS NULL
     ON CONFLICT DO UPDATE SET times = times + 1, last_at = excluded.last_at`,
  )
    .bind(id, reason, Date.now())
    .run();
  return meta.changes > 0;
}

/** Null when the key in the header is from a moderator's phone, or the error response. */
export async function onlyModerators(request: Request): Promise<Response | null> {
  const key = keyIn(request);
  const known =
    isKey(key) &&
    (await env.DB.prepare("SELECT 1 FROM moderators WHERE key_hash = ?")
      .bind(await hashKey(key))
      .first());
  return known ? null : failure(403, "Este teléfono todavía no tiene permiso.");
}

type Row = Pick<ReportedViejo, "id" | "name" | "phrase" | "sign" | "reportedAt"> &
  Record<"authors" | "wishes" | "reasons", string> & { hidden: number };

/** The reported viejos and the hidden ones: first what is left to decide, the latest report on top. */
export async function reportedViejos(): Promise<ReportedViejo[]> {
  const { results } = await env.DB.prepare(
    `SELECT id, name, phrase, hidden_at IS NOT NULL AS hidden,
            (SELECT text FROM contributions WHERE viejo_id = v.id AND part = 'sign') AS sign,
            (SELECT json_group_array(DISTINCT author) FROM contributions WHERE viejo_id = v.id) AS authors,
            -- Nobody reads a wish before midnight, not even here
            (SELECT json_group_array(message) FROM contributions
             WHERE viejo_id = v.id AND message IS NOT NULL AND v.burns_at <= ?1) AS wishes,
            (SELECT json_group_object(reason, times) FROM reports WHERE viejo_id = v.id) AS reasons,
            (SELECT max(last_at) FROM reports WHERE viejo_id = v.id) AS reportedAt
     FROM viejos AS v
     WHERE id IN (SELECT viejo_id FROM reports UNION SELECT id FROM viejos WHERE hidden_at IS NOT NULL)
     ORDER BY hidden, reportedAt DESC LIMIT ?2`,
  )
    .bind(Date.now(), MOST)
    .all<Row>();
  return results.map((row) => ({
    ...row,
    hidden: Boolean(row.hidden),
    authors: JSON.parse(row.authors),
    wishes: JSON.parse(row.wishes),
    reasons: JSON.parse(row.reasons),
  }));
}

/** Takes a viejo out of sight. Returns whether it exists. */
export async function hide(id: string): Promise<boolean> {
  const { meta } = await env.DB.prepare("UPDATE viejos SET hidden_at = coalesce(hidden_at, ?) WHERE id = ?")
    .bind(Date.now(), id)
    .run();
  return meta.changes > 0;
}

/** Leaves a viejo in sight, or brings it back, and clears its reports. Returns whether it exists. */
export async function keep(id: string): Promise<boolean> {
  const [viejo] = await env.DB.batch([
    env.DB.prepare("UPDATE viejos SET hidden_at = NULL WHERE id = ?").bind(id),
    env.DB.prepare("DELETE FROM reports WHERE viejo_id = ?").bind(id),
  ]);
  return Boolean(viejo?.meta.changes);
}
