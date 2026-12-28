// The keys of a viejo: the id in the view link, the one in the build link and the owner code.
// The phone of a moderator makes its own key with this too.

// No 0, O, I or l, which are easy to mix up when copying by hand
const LETTERS = "123456789ABCDEFGHJKLMNPQRSTUVWXYZabcdefghijkmnopqrstuvwxyz";
const LENGTH = 22; // 22 letters out of 58 are 128 bits: no one guesses that

export function createKey(): string {
  let key = "";
  while (key.length < LENGTH) {
    for (const byte of crypto.getRandomValues(new Uint8Array(LENGTH))) {
      // Anything above 58 is dropped, so every letter is equally likely
      key += LETTERS[byte & 63] ?? "";
    }
  }
  return key.slice(0, LENGTH);
}

export const isKey = (value: unknown): value is string =>
  typeof value === "string" && value.length === LENGTH && [...value].every((letter) => LETTERS.includes(letter));

/** The SHA-256 of a key. It needs no salt because the key is random, not a password. */
export async function hashKey(key: string): Promise<string> {
  const hash = await crypto.subtle.digest("SHA-256", new TextEncoder().encode(key));
  return [...new Uint8Array(hash)].map((byte) => byte.toString(16).padStart(2, "0")).join("");
}
