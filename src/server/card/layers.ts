import type { Doll } from "../../viejo";

/*
 * The picture of a viejo, put together from layers that `pnpm card` cuts out of the 3D figure.
 *
 * Each file in public/card holds one or more layers. It starts with how many there are and where each one goes
 * (x, y, width, height), as 16-bit numbers. Then, for each layer, one byte per pixel with its color, and another with
 * how close it is: 0 is nothing, 1 only shows over the background, and up to 255 the higher one covers the other.
 * That is all it takes to dress him in any order, and a new piece fits without touching this.
 */

export const WIDTH = 1200;
export const HEIGHT = 630;
/** How much gunpowder fits around him: the spots in design/doll/scene.js. */
export const SPOTS = 16;

/** The files that a doll needs. For gunpowder, `spots` says which of the places around him it fills. */
export function layersOf(doll: Doll): { file: string; spots?: number[] }[] {
  const files: { file: string; spots?: number[] }[] = [
    { file: "background" },
    { file: `hat-${doll.hat}` },
    { file: `shirt-${doll.shirt}` },
    { file: `pants-${doll.pants}` },
    { file: `shoes-${doll.shoes}` },
    { file: `face-${doll.face}` },
    ...(doll.hair === "none" ? [] : [{ file: `hair-${doll.hair}` }]),
    ...doll.props.map((piece) => ({ file: `props-${piece}` })),
    ...(doll.sign ? [{ file: "sign" }] : []),
  ];
  const powder = new Map<string, number[]>();
  for (const [spot, { type }] of doll.gifts.slice(0, SPOTS).entries()) {
    // The first carga cerrada hangs from his neck
    if (type === "strip" && !powder.has("drape")) powder.set("drape", [0]);
    else powder.set(type, [...(powder.get(type) ?? []), spot]);
  }
  for (const [type, spots] of powder) files.push({ file: `gunpowder-${type}`, spots });
  return files;
}

/** Lays the layers of a file over the picture. Whatever is closer stays on top. */
export function lay(pixels: Uint8Array, near: Uint8Array, file: ArrayBuffer, spots?: number[], first = false) {
  const head = new Uint16Array(file, 0, 1 + 4 * (new Uint16Array(file, 0, 1)[0] ?? 0));
  const bytes = new Uint8Array(file);
  let at = head.byteLength;
  for (let i = 0; i < (head[0] ?? 0); i++) {
    const [x, y, w, h] = head.subarray(1 + i * 4, 5 + i * 4) as unknown as [number, number, number, number];
    const size = w * h;
    if (!spots || spots.includes(i))
      if (first)
        // The background goes first, over nothing, so there is nothing to compare
        for (let row = 0; row < h; row++) {
          const from = at + row * w;
          const to = (y + row) * WIDTH + x;
          pixels.set(bytes.subarray(from, from + w), to);
          near.set(bytes.subarray(from + size, from + size + w), to);
        }
      else
        for (let row = 0; row < h; row++) {
          let from = at + row * w;
          let to = (y + row) * WIDTH + x;
          for (const end = from + w; from < end; from++, to++) {
            const close = bytes[from + size] as number;
            if (close && close >= (near[to] as number)) {
              near[to] = close;
              pixels[to] = bytes[from] as number;
            }
          }
        }
    at += size * 2;
  }
}
