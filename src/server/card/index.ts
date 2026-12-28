import type { Doll } from "../../viejo";
import card from "./card.json";
import { HEIGHT, lay, layersOf, skyOf, WIDTH } from "./layers";
import { type Deflate, toPng } from "./png";
import { write } from "./sign";

const bytes = (text: string) => Uint8Array.from(atob(text), (c) => c.charCodeAt(0));
/** Changes when `pnpm card` draws something in another way. */
export const VERSION = card.version;
type Dyed = Record<string, { start: number; colors: Record<string, string> }>;

/** The colors of a picture: the shared ones, the ones of his sky, and the ones of the cloth he wears. */
function paletteOf(doll: Doll): Uint8Array {
  const palette = bytes(card.palette);
  const night = (card.sky.colors as Record<string, string>)[skyOf(doll)];
  if (night) palette.set(bytes(night), card.sky.start * 3);
  const worn: Record<string, string> = { hat: doll.hatColor, shirt: doll.shirtColor, pants: doll.pantsColor };
  for (const [part, { start, colors }] of Object.entries(card.cloth as Dyed)) {
    const own = colors[worn[part] ?? ""];
    if (own) palette.set(bytes(own), start * 3);
  }
  return palette;
}

/**
 * The picture that shows up when someone shares the link of a viejo, as a PNG. `load` brings a file of public/card, or
 * null if it isn't there: a new piece works without its layer, and until someone saves it the picture goes without it.
 */
export async function drawCard(
  doll: Doll,
  load: (file: string) => Promise<ArrayBuffer | null>,
  deflate?: Deflate,
): Promise<Uint8Array> {
  const layers = layersOf(doll);
  const [sky, ...files] = await Promise.all([
    load(`sky-${skyOf(doll)}`),
    ...layers.map(({ file }) => load(file)),
    doll.sign ? load("letters") : null,
  ]);
  const pixels = new Uint8Array(WIDTH * HEIGHT);
  const near = new Uint8Array(WIDTH * HEIGHT);
  if (sky) pixels.set(new Uint8Array(sky));
  for (const [i, { spots }] of layers.entries()) {
    const file = files[i];
    if (file) lay(pixels, near, file, spots);
  }
  const board = files[layers.findIndex(({ file }) => file === "sign")];
  const letters = files.at(-1);
  if (board && letters) write(pixels, near, board, new Uint8Array(letters), doll.sign);
  return toPng(pixels, WIDTH, HEIGHT, paletteOf(doll), deflate);
}
