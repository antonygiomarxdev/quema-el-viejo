// Invisible characters that flip the text direction or pass for an empty name
const TRICKS = /[\u200B\u200E\u200F\u202A-\u202E\u2060\u2066-\u2069\uFEFF]/g;
const VISIBLE = /[\p{L}\p{N}\p{P}\p{S}]/u;

/**
 * Puts what someone wrote on a single line, without control characters.
 * Returns `""` when it says nothing, and `null` when it is not text or too long. Escaping HTML is up to whoever renders it.
 */
export function cleanText(value: unknown, max: number): string | null {
  if (typeof value !== "string") return null;
  const text = value
    .toWellFormed()
    .normalize("NFC")
    .replace(TRICKS, "")
    .replace(/[\p{Cc}\s]+/gu, " ")
    .trim();
  if (text.length > max) return null;
  return VISIBLE.test(text) ? text : "";
}
