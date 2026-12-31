import { env } from "cloudflare:workers";
import { CLOSES_BEFORE, type Contribution, NICARAGUA_MIDNIGHT, type Viejo } from "../contract";
import { failure } from "./http";
import { createKey, hashKey, isKey } from "./keys";

/** Saves a new viejo. The keys leave here only once: the database keeps their SHA-256. */
export async function createViejo(name: string, phrase: string | null) {
  const id = createKey();
  const buildKey = createKey();
  const ownerCode = createKey();
  await env.DB.prepare(
    "INSERT INTO viejos (id, name, phrase, burns_at, build_key_hash, owner_code_hash) VALUES (?, ?, ?, ?, ?, ?)",
  )
    .bind(id, name, phrase, NICARAGUA_MIDNIGHT, await hashKey(buildKey), await hashKey(ownerCode))
    .run();
  return { id, buildKey, ownerCode };
}

/** Server time rules: a phone clock can't open the messages early or keep the viejo open late. */
export const hasBurned = (burnsAt: number) => Date.now() >= burnsAt;

/** The last two minutes the fuse is already burning: nobody adds anything else. */
export const isFuseLit = (burnsAt: number) => hasBurned(burnsAt - CLOSES_BEFORE);

type ContributionRow = { [Field in keyof Contribution]-?: Contribution[Field] | null } & { hasMessage: number };

/** What anyone with the view link can see. It never includes the keys, and a hidden viejo is not there at all. */
export async function findViejo(id: unknown): Promise<Viejo | null> {
  if (!isKey(id)) return null;
  const [viejos, contributions] = await env.DB.batch([
    env.DB.prepare("SELECT id, name, phrase, burns_at AS burnsAt FROM viejos WHERE id = ? AND hidden_at IS NULL").bind(
      id,
    ),
    // Before midnight, the words of a wish never even leave the database. This CASE is the only place that decides it
    env.DB.prepare(
      `SELECT n, author, part, piece, color, text, message IS NOT NULL AS hasMessage,
              CASE WHEN ? >= burns_at THEN message END AS message
       FROM contributions JOIN viejos ON viejos.id = viejo_id WHERE viejo_id = ? ORDER BY n`,
    ).bind(Date.now(), id),
  ]);
  const viejo = viejos?.results[0] as Omit<Viejo, "contributions"> | undefined;
  if (!viejo) return null;
  const rows = (contributions?.results ?? []) as ContributionRow[];
  return {
    ...viejo,
    contributions: rows.map(({ hasMessage, message, color, text, ...row }) => ({
      ...(row as Contribution),
      ...(color && { color }),
      ...(text && { text }),
      ...(hasMessage && { message }),
    })),
  };
}

/** Whether a moderator took it out of sight. */
export const isHidden = async (id: unknown) =>
  isKey(id) &&
  (await env.DB.prepare("SELECT 1 FROM viejos WHERE id = ? AND hidden_at IS NOT NULL").bind(id).first()) !== null;

const hidden = () => failure(410, "Este viejo no está a la vista.");
const missing = () => failure(404, "Este viejo no existe, o ya lo borraron.");

/** The error response for a viejo that can't be seen. 410 tells the open pages to stop showing it. */
export const whyNotSeen = async (id: unknown) => ((await isHidden(id)) ? hidden() : missing());

/** The key that comes in the header, which may not be a key at all. */
export const keyIn = (request: Request) => request.headers.get("authorization")?.replace(/^Bearer /, "");

/**
 * The viejo that the key in the header opens, or the error response. `kind` says which of the two keys is needed.
 * A hidden one stays closed, even to its owner, unless `evenHidden`.
 */
export async function openWith(
  kind: "build_key" | "owner_code",
  id: unknown,
  request: Request,
  { evenHidden = false } = {},
) {
  const key = keyIn(request);
  const row =
    isKey(id) &&
    (await env.DB.prepare(
      `SELECT id, burns_at AS burnsAt, hidden_at AS hiddenAt, ${kind}_hash AS hash FROM viejos WHERE id = ?`,
    )
      .bind(id)
      .first<{ id: string; burnsAt: number; hiddenAt: number | null; hash: string }>());
  if (!row) return missing();
  if (row.hiddenAt !== null && !evenHidden) return hidden();
  if (isKey(key) && (await hashKey(key)) === row.hash) return { id: row.id, burnsAt: row.burnsAt };
  return failure(
    403,
    kind === "build_key"
      ? "Este link ya no sirve para armar. Pedí que te manden el nuevo."
      : "Con eso no se puede cuidar este viejo. Fijate que esté completo.",
  );
}

/** Replaces the build link: the previous one stops working. */
export async function renewBuildKey(id: string): Promise<string> {
  const buildKey = createKey();
  await env.DB.prepare("UPDATE viejos SET build_key_hash = ? WHERE id = ?")
    .bind(await hashKey(buildKey), id)
    .run();
  return buildKey;
}

/** Deletes the viejo with all its contributions. */
export const deleteViejo = (id: string) => env.DB.prepare("DELETE FROM viejos WHERE id = ?").bind(id).run();

/** Its place on the map, or null when it is not there. Only the owner gets to know. */
export const placeOf = (id: string) =>
  env.DB.prepare("SELECT place_id FROM viejos WHERE id = ?").bind(id).first<number | null>("place_id");

/** Puts it on a place of the map, or takes it off with null. Returns whether the place exists. */
export async function moveTo(id: string, placeId: number | null): Promise<boolean> {
  const { meta } = await env.DB.prepare(
    "UPDATE viejos SET place_id = ?1 WHERE id = ?2 AND (?1 IS NULL OR EXISTS (SELECT 1 FROM places WHERE id = ?1))",
  )
    .bind(placeId, id)
    .run();
  return meta.changes > 0;
}
