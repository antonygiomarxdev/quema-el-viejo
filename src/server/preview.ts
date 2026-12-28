import { deflateSync } from "node:zlib";
import type { Viejo } from "../contract";
import { toDoll } from "../viejo";
import { drawCard, VERSION } from "./card";

const many = (n: number, one: string, more: string) => `${n} ${n === 1 ? one : more}`;

/** The line under the name when the link is pasted in a chat. It tells how many wishes there are, never what they say. */
export function describe({ contributions }: Viejo, burned: boolean): string {
  if (burned) return "Ya se quemó. Entrá a ver qué se fue con él.";
  const powder = contributions.filter(({ part }) => part === "gunpowder").length;
  const wishes = contributions.filter(({ message }) => message !== undefined).length;
  // The same words greet who was invited to build him and who only came to look: a chat can't tell the two links apart
  const has = [
    powder && many(powder, "pólvora", "pólvoras"),
    wishes && many(wishes, "deseo que se abre", "deseos que se abren"),
  ].filter(Boolean);
  const start = has.length ? `Ya tiene ${has.join(" y ")}` : "";
  if (wishes) return `${start} a las doce del 31.`;
  return `${start && `${start}. `}Se arma entre todos y se quema a las doce del 31.`;
}

/** Changes when he does, so a chat that already has the picture asks for the new one. */
export const pictureOf = ({ id, contributions }: Viejo) =>
  `/v/${id}/card.png?v=${VERSION}-${contributions.length}-${contributions.at(-1)?.n ?? 0}`;

/** The layers this server already read. They never change until the next version is published. */
const read = new Map<string, Promise<ArrayBuffer | null>>();

/** The picture of a viejo. Two that look the same share it, and its address in the cache says nothing of whose it is. */
export async function cardOf({ contributions }: Viejo, origin: string, assets: Fetcher): Promise<Response> {
  const doll = toDoll(contributions);
  const look = await crypto.subtle.digest("SHA-256", new TextEncoder().encode(JSON.stringify(doll)));
  const name = [...new Uint8Array(look)].map((byte) => byte.toString(16).padStart(2, "0")).join("");
  const key = `${origin}/card/${VERSION}/${name}.png`;
  // The one from Cloudflare, not the one from the browser
  const { default: cache } = caches as unknown as { default: Cache };
  const saved = await cache.match(key);
  if (saved) return new Response(saved.body, saved);

  const load = (file: string) => {
    let layer = read.get(file);
    if (!layer) {
      layer = assets.fetch(`${origin}/card/${file}.bin`).then((r) => (r.ok ? r.arrayBuffer() : null));
      layer.catch(() => read.delete(file));
      read.set(file, layer);
    }
    return layer;
  };
  const png = (await drawCard(doll, load, (bytes) => deflateSync(bytes, { level: 1 }))) as Uint8Array<ArrayBuffer>;
  const answer = () =>
    new Response(png, { headers: { "Content-Type": "image/png", "Cache-Control": "public, max-age=86400" } });
  await cache.put(key, answer());
  return answer();
}
