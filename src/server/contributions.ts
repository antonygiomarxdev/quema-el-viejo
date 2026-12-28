import { env } from "cloudflare:workers";
import { COLORED_PARTS, type Contribution, LIMITS, MAX_CONTRIBUTIONS, PARTS, type Part } from "../contract";
import { hasColor, hasPiece } from "./catalog";
import { cleanText } from "./text";

export type NewContribution = Pick<Contribution, "author" | "part" | "piece"> & {
  color: string | null;
  text: string | null;
  message: string | null;
};

const TAKEN: Record<Exclude<Part, "gunpowder">, string> = {
  face: "la cara",
  hair: "la barba o el bigote",
  hat: "el sombrero",
  shirt: "la camisa",
  pants: "el pantalón",
  shoes: "los zapatos",
  props: "ese accesorio",
  sign: "el cartel",
};

/** Validates a contribution. When something is wrong, returns the text that explains it. */
export function readContribution(body: Record<string, unknown>): NewContribution | string {
  const part = PARTS.find((name) => name === body.part);
  if (!part || !hasPiece(part, body.piece)) return "Esa pieza no existe.";
  const author = cleanText(body.author, LIMITS.author);
  if (!author) return `Poné tu nombre, de hasta ${LIMITS.author} letras.`;
  const contribution: NewContribution = { author, part, piece: body.piece, color: null, text: null, message: null };

  if (COLORED_PARTS.includes(part)) {
    if (!hasColor(body.color)) return "Ese color no existe.";
    contribution.color = body.color;
  }
  if (part === "sign") {
    contribution.text = cleanText(body.text, LIMITS.sign);
    if (!contribution.text) return `Escribí el cartel, de hasta ${LIMITS.sign} letras.`;
  }
  if (part === "gunpowder") {
    const message = cleanText(body.message ?? "", LIMITS.message);
    if (message === null) return `El mensaje puede tener hasta ${LIMITS.message} letras.`;
    contribution.message = message || null;
  }
  return contribution;
}

/** Adds a contribution and returns its number, or null when that part is taken or the viejo is full. */
export async function addContribution(viejoId: string, c: NewContribution): Promise<number | null> {
  return env.DB.prepare(
    `INSERT INTO contributions (viejo_id, author, part, piece, color, text, message)
     SELECT ?1, ?2, ?3, ?4, ?5, ?6, ?7
     WHERE (SELECT count(*) FROM contributions WHERE viejo_id = ?1) < ?8
     ON CONFLICT DO NOTHING
     RETURNING n`,
  )
    .bind(viejoId, c.author, c.part, c.piece, c.color, c.text, c.message, MAX_CONTRIBUTIONS)
    .first<number>("n");
}

/** Why a contribution didn't make it, with the name of whoever got there first. */
export async function whyNot(viejoId: string, { part, piece }: NewContribution): Promise<string> {
  const first =
    part === "gunpowder"
      ? null
      : await env.DB.prepare(
          "SELECT author FROM contributions WHERE viejo_id = ? AND part = ? AND (part <> 'props' OR piece = ?)",
        )
          .bind(viejoId, part, piece)
          .first<string>("author");
  return first && part !== "gunpowder" ? `${first} ya puso ${TAKEN[part]}.` : "A este viejo ya no le cabe nada más.";
}

export async function removeContribution(viejoId: string, n: number): Promise<boolean> {
  const { meta } = await env.DB.prepare("DELETE FROM contributions WHERE viejo_id = ? AND n = ?")
    .bind(viejoId, n)
    .run();
  return meta.changes > 0;
}
