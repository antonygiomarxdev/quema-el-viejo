import card from "./card.json";
import { WIDTH } from "./layers";

const { corners, inks, shades } = card.sign;
const { size: SIZE, wide: WIDE, tall: TALL } = card.letters;
/** The empty space around each letter in the strip. */
const PAD = card.letters.pad;
const LETTERS = card.letters.at as unknown as Record<string, [x: number, width: number]>;

/* The same measurements as `sign` in design/doll/pieces.js, so both say the same in the same place */
const BOARD = { w: 768, h: 480 };
const lineTilt = (i: number) => (i % 2 ? 0.015 : -0.025);

const widthOf = (text: string) => [...text].reduce((sum, c) => sum + (LETTERS[c]?.[1] ?? 0), 0) / SIZE;

/** Splits what the sign says into lines and picks the size of the letters. Drops what the font can't write, like emoji. */
export function setSign(text: string): { lines: string[]; size: number } {
  const clean = [...text.replace(/\p{Extended_Pictographic}/gu, "")].filter((c) => LETTERS[c]).join("");
  const lines: string[] = [];
  for (const word of clean.split(" ").filter(Boolean)) {
    const last = lines.at(-1);
    if (last && `${last} ${word}`.length <= 9) lines[lines.length - 1] = `${last} ${word}`;
    else lines.push(word);
  }
  if (!lines.length) return { lines, size: 0 };
  const widest = Math.max(...lines.map(widthOf));
  return { lines, size: Math.min(210, 360 / lines.length, (BOARD.w * 0.66) / widest) };
}

/** From a point on the picture to one on the board. It is flat, so its four corners are enough to know. */
const toBoard = (() => {
  const [a, b, c, d] = corners as unknown as [number, number][] as [
    [number, number],
    [number, number],
    [number, number],
    [number, number],
  ];
  // The square to the four corners, and then the other way around
  const dx1 = b[0] - c[0];
  const dx2 = d[0] - c[0];
  const sx = a[0] - b[0] + c[0] - d[0];
  const dy1 = b[1] - c[1];
  const dy2 = d[1] - c[1];
  const sy = a[1] - b[1] + c[1] - d[1];
  const den = dx1 * dy2 - dx2 * dy1;
  const g = (sx * dy2 - dx2 * sy) / den;
  const h = (dx1 * sy - sx * dy1) / den;
  const m = [
    b[0] - a[0] + g * b[0],
    d[0] - a[0] + h * d[0],
    a[0],
    b[1] - a[1] + g * b[1],
    d[1] - a[1] + h * d[1],
    a[1],
  ];
  const [A, B, C, D, E, F] = m as [number, number, number, number, number, number];
  const inv = [
    E - F * h,
    C * h - B,
    B * F - C * E,
    F * g - D,
    A - C * g,
    C * D - A * F,
    D * h - E * g,
    B * g - A * h,
    A * E - B * D,
  ];
  return (x: number, y: number): [number, number] => {
    const [i0, i1, i2, i3, i4, i5, i6, i7, i8] = inv as [
      number,
      number,
      number,
      number,
      number,
      number,
      number,
      number,
      number,
    ];
    const w = i6 * x + i7 * y + i8;
    return [((i0 * x + i1 * y + i2) / w) * BOARD.w, ((i3 * x + i4 * y + i5) / w) * BOARD.h];
  };
})();

/** The other way around, from the board to the picture. */
function toPicture(u: number, v: number): [number, number] {
  // Close enough to a flat map to walk there in a few steps
  let [x, y] = corners[0] as [number, number];
  for (let i = 0; i < 6; i++) {
    const [u0, v0] = toBoard(x, y);
    const [ux, vx] = toBoard(x + 1, y);
    const [uy, vy] = toBoard(x, y + 1);
    const [a, b, c, d] = [ux - u0, uy - u0, vx - v0, vy - v0];
    const det = a * d - b * c;
    x += (d * (u - u0) - b * (v - v0)) / det;
    y += (a * (v - v0) - c * (u - u0)) / det;
  }
  return [x, y];
}

/**
 * Writes on the board, only where nothing covers it: `near` has to be the same as in the layer of the sign.
 * It goes letter by letter, and only over the pixels of each one: the server has very little time for all this.
 */
export function write(pixels: Uint8Array, near: Uint8Array, board: ArrayBuffer, letters: Uint8Array, text: string) {
  const { lines, size } = setSign(text);
  if (!lines.length) return;
  const [, left, top, w, h] = new Uint16Array(board, 0, 5) as unknown as [number, number, number, number, number];
  const own = new Uint8Array(board, 10 + w * h);
  const scale = SIZE / size;

  for (const [i, line] of lines.entries()) {
    const middle = BOARD.h / 2 + (i - (lines.length - 1) / 2) * size * 0.98 + size * 0.04;
    const tilt = lineTilt(i);
    const ink = inks[i % 2] as number;
    let start = (-widthOf(line) * size) / 2;
    for (const c of line) {
      const [column, width] = LETTERS[c] as [number, number];
      const from = start;
      start += width / scale;
      if (c === " ") continue;
      // The corner of the letter on the board, and how far each pixel moves over it, in pixels of the letter
      const reach = (width + PAD * 2) / scale;
      const ends = [from - PAD / scale, from - PAD / scale + reach].flatMap((x) =>
        [-TALL / 2 / scale, TALL / 2 / scale].map((y) => toPicture(BOARD.w / 2 + x - y * tilt, middle + y + x * tilt)),
      );
      const xs = ends.map(([x]) => x);
      const ys = ends.map(([, y]) => y);
      const x0 = Math.max(left, Math.floor(Math.min(...xs)));
      const x1 = Math.min(left + w, Math.ceil(Math.max(...xs)));
      const y0 = Math.max(top, Math.floor(Math.min(...ys)));
      const y1 = Math.min(top + h, Math.ceil(Math.max(...ys)));
      const onLetter = (x: number, y: number): [number, number] => {
        const [u, v] = toBoard(x, y);
        const dx = u - BOARD.w / 2;
        const dy = v - middle - dx * tilt;
        return [(dx + dy * tilt - from) * scale, dy * scale + TALL / 2];
      };
      // A letter is so small that it can pass for flat
      const [ox, oy] = onLetter(x0, y0);
      const [rx, ry] = onLetter(x0 + 1, y0);
      const [dx, dy] = onLetter(x0, y0 + 1);
      for (let y = y0; y < y1; y++)
        for (let x = x0; x < x1; x++) {
          const to = y * WIDTH + x;
          const close = own[(y - top) * w + x - left] as number;
          if (close < 2 || near[to] !== close) continue;
          let sum = 0;
          for (let s = 0; s < 4; s++) {
            const px = x - x0 + (s & 1 ? 0.75 : 0.25);
            const py = y - y0 + (s & 2 ? 0.75 : 0.25);
            const lx = ox + px * (rx - ox) + py * (dx - ox);
            const ly = oy + px * (ry - oy) + py * (dy - oy);
            if (lx <= -PAD || lx >= width + PAD - 1 || ly < 0 || ly >= TALL - 1) continue;
            const cx = Math.floor(column + lx);
            const cy = Math.floor(ly);
            const fx = column + lx - cx;
            const fy = ly - cy;
            const p = cy * WIDE + cx;
            sum +=
              ((letters[p] as number) * (1 - fx) + (letters[p + 1] as number) * fx) * (1 - fy) +
              ((letters[p + WIDE] as number) * (1 - fx) + (letters[p + WIDE + 1] as number) * fx) * fy;
          }
          const shade = Math.round((sum / 4 / 255) * shades);
          // Letters can touch: the darkest one stays
          const now = pixels[to] as number;
          if (shade && !(now >= ink + shade - 1 && now < ink + shades)) pixels[to] = ink + shade - 1;
        }
    }
  }
}
