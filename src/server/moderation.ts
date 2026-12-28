import { env } from "cloudflare:workers";
import type { Decision, ReportedViejo, ReportReason } from "../contract";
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

/** The name of the moderator's phone whose key comes in the header, or the error response. */
export async function moderatorOf(request: Request): Promise<string | Response> {
  const key = keyIn(request);
  const name =
    isKey(key) &&
    (await env.DB.prepare("SELECT name FROM moderators WHERE key_hash = ?")
      .bind(await hashKey(key))
      .first<string>("name"));
  return name || failure(403, "Este teléfono todavía no tiene permiso.");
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

type DecisionRow = Omit<Decision, "hidden"> & { hidden: number };
const DECISIONS = `SELECT viejos.name AS viejo, decisions.hidden, moderator, decided_at AS at
                   FROM decisions JOIN viejos ON viejos.id = viejo_id`;
const toDecision = (row: DecisionRow): Decision => ({ ...row, hidden: Boolean(row.hidden) });

/** Who decided what, the latest first. */
export async function lastDecisions(): Promise<Decision[]> {
  const { results } = await env.DB.prepare(`${DECISIONS} ORDER BY n DESC LIMIT ?`).bind(MOST).all<DecisionRow>();
  return results.map(toDecision);
}

/**
 * Hides a viejo, or leaves him in sight and clears his reports, and writes down who did it.
 * This is the only place that hides anything: whoever calls it has to go through `moderatorOf` first.
 * Returns null when he doesn't exist.
 */
export async function decide(id: string, hidden: boolean, moderator: string): Promise<Decision | null> {
  const now = Date.now();
  const results = await env.DB.batch<DecisionRow>([
    env.DB.prepare(
      "INSERT INTO decisions (viejo_id, hidden, moderator, decided_at) SELECT id, ?2, ?3, ?4 FROM viejos WHERE id = ?1",
    ).bind(id, Number(hidden), moderator, now),
    hidden
      ? env.DB.prepare("UPDATE viejos SET hidden_at = coalesce(hidden_at, ?) WHERE id = ?").bind(now, id)
      : env.DB.prepare("UPDATE viejos SET hidden_at = NULL WHERE id = ?").bind(id),
    ...(hidden ? [] : [env.DB.prepare("DELETE FROM reports WHERE viejo_id = ?").bind(id)]),
    env.DB.prepare(`${DECISIONS} WHERE viejo_id = ? ORDER BY n DESC LIMIT 1`).bind(id),
  ]);
  const made = results.at(-1)?.results[0];
  return made ? toDecision(made) : null;
}
