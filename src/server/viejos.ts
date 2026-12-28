import { env } from "cloudflare:workers";
import { NICARAGUA_MIDNIGHT, type Viejo } from "../contract";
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

/** What anyone with the view link can see. It never includes the keys. */
export async function findViejo(id: unknown): Promise<Viejo | null> {
  if (!isKey(id)) return null;
  const row = await env.DB.prepare("SELECT id, name, phrase, burns_at AS burnsAt FROM viejos WHERE id = ?")
    .bind(id)
    .first<Omit<Viejo, "contributions">>();
  return row && { ...row, contributions: [] };
}
