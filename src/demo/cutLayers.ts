import { Box3, MeshDepthMaterial, RGBADepthPacking, Vector3, WebGLRenderTarget } from "three";
import { CLOTH_COLORS, DollScene, POWDER, paintSky, Wishes } from "../../design/doll.js";
import { LOGO } from "../../design/logo.js";
import type { Part } from "../contract";
import { HEIGHT, SKIES, SPOTS, WIDTH } from "../server/card/layers";
import { BARE_DOLL, type Doll } from "../viejo";
import { optionsOf } from "../viejo-page/names";

/**
 * Cuts the viejo into layers, so the server can put together the picture of each one without any 3D.
 * `pnpm card` saves them in public/card. What each file holds is explained in src/server/card/layers.ts.
 */
/** The part of the card where the viejo and his gunpowder fit. */
const LEFT = 300;
const SIDE = 600;
/** Everything is drawn at twice the size, so the edges come out smooth. */
const FINE = 2;
const PAGE = [0x0f, 0x2d, 0x35] as const;
/** The number of the first wish in the skies: it decides how each lantern looks. */
const FIRST = 964;

/** How the 256 colors of each picture are shared out. The first one is the background. */
const CLOTH = { hat: [1, 38], shirt: [39, 46], pants: [85, 34] } as const;
const INKS = 7; // shades between the cardboard and each of the two inks of the sign
const SIGN = 119;
/** Each sky brings its own, so a few are enough for a whole night. */
const SKY = [SIGN + INKS * 2, 52] as const;
const FIXED = [SKY[0] + SKY[1], 256 - SKY[0] - SKY[1]] as const;

type Thing = {
  visible: boolean;
  children: Thing[];
  isMesh?: boolean;
  isSprite?: boolean;
  traverse(f: (o: Thing) => void): void;
};
type Vector = { x: number; y: number; z: number; project(camera: unknown): Vector };
/** What this page needs from the inside of the scene, which nobody else touches. */
type Studio = {
  s: Thing & { overrideMaterial: unknown; updateMatrixWorld(force: boolean): void };
  r: {
    domElement: HTMLCanvasElement;
    shadowMap: { needsUpdate: boolean };
    getContext(): WebGL2RenderingContext;
    render(scene: unknown, camera: unknown): void;
    setClearColor(color: string, alpha: number): void;
    setSize(width: number, height: number, style: boolean): void;
    setRenderTarget(target: unknown): void;
    readRenderTargetPixels(target: unknown, x: number, y: number, w: number, h: number, into: Uint8Array): void;
    dispose(): void;
    forceContextLoss(): void;
  };
  cam: { position: { length(): number }; setViewOffset(...box: number[]): void };
  floor: Thing;
  gifts: Thing;
  worn: Map<string, { groups: Thing[] }>;
  sign: Thing & { children: (Thing & { children: Thing[] })[] };
  frame: { tall: number; wide: number; y: number };
  eye: unknown;
  spin: number;
  spinTarget: number;
  setDoll(doll: Doll, bounce: boolean): void;
  resize(width: number, height: number, dpr: number): void;
  step(seconds: number): void;
};

const log = document.querySelector<HTMLElement>("#log");
const data = document.querySelector<HTMLElement>("#data");
const breathe = (text: string) => {
  if (log) log.textContent = text;
  return new Promise((resolve) => setTimeout(resolve));
};

// The same numbers every time, so the files only change when the viejo does
let seed = 2026;
const random = () => {
  seed = (seed * 16807) % 2147483647;
  return seed / 2147483647;
};
Math.random = random;

await document.fonts.load('40px "Permanent Marker"');
await document.fonts.load('40px "Bagel Fat One"');
const canvas = document.createElement("canvas");
const scene = new DollScene(canvas, { photo: 1 }) as unknown as Studio;
const gl = scene.r.getContext();
scene.resize(SIDE * FINE, HEIGHT * FINE, 1);

/** The part of the card in view, in pixels. Looking only at the piece is much faster. */
type Box = { x: number; y: number; w: number; h: number };
const EVERYTHING: Box = { x: LEFT, y: 0, w: SIDE, h: HEIGHT };
let view = EVERYTHING;
const look = (box: Box) => {
  view = box;
  scene.r.setSize(box.w * FINE, box.h * FINE, false);
  scene.cam.setViewOffset(WIDTH * FINE, HEIGHT * FINE, box.x * FINE, box.y * FINE, box.w * FINE, box.h * FINE);
};
const boxOf = (seen: Thing[]): Box => {
  look({ x: 0, y: 0, w: WIDTH, h: HEIGHT });
  scene.s.updateMatrixWorld(true);
  const all = new Box3();
  for (const thing of seen) all.expandByObject(thing as never);
  if (all.isEmpty()) return { x: LEFT, y: 0, w: 1, h: 1 };
  const xs: number[] = [];
  const ys: number[] = [];
  for (const x of [all.min.x, all.max.x])
    for (const y of [all.min.y, all.max.y])
      for (const z of [all.min.z, all.max.z]) {
        const p = new Vector3(x, y, z).project(scene.cam as never);
        xs.push(((p.x + 1) / 2) * WIDTH);
        ys.push(((1 - p.y) / 2) * HEIGHT);
      }
  const x = Math.max(0, Math.floor(Math.min(...xs)) - 2);
  const y = Math.max(0, Math.floor(Math.min(...ys)) - 2);
  return {
    x,
    y,
    w: Math.min(WIDTH, Math.ceil(Math.max(...xs)) + 2) - x,
    h: Math.min(HEIGHT, Math.ceil(Math.max(...ys)) + 2) - y,
  };
};

const pose = (doll: Partial<Doll>) => {
  scene.setDoll({ ...BARE_DOLL, ...doll }, false);
  scene.spin = scene.spinTarget = -0.3;
  scene.frame = { tall: 7.37, wide: 4.6, y: 2.19 };
  scene.eye = null;
  scene.step(0.001);
  const camera = scene.cam as unknown as { aspect: number; updateProjectionMatrix(): void };
  camera.aspect = WIDTH / HEIGHT;
  scene.eye = null;
  scene.step(0);
  look(EVERYTHING);
  scene.r.setClearColor("#000000", 0);
};

/* ---------- Taking the layers ---------- */
const raw = new Uint8Array(WIDTH * HEIGHT * FINE * FINE * 4);
const read = () => gl.readPixels(0, 0, view.w * FINE, view.h * FINE, gl.RGBA, gl.UNSIGNED_BYTE, raw);

/** Colors without the light of the background, how much of each pixel is covered, and how close it is. */
interface Shot {
  box: Box;
  color: Float32Array;
  cover: Float32Array;
  near: Uint8Array;
}

/** Runs `take` with only `seen` in view. The shadows are the ones of the whole viejo. */
const isolate = <T>(seen: Thing[], take: () => T): T => {
  scene.r.shadowMap.needsUpdate = true;
  scene.r.render(scene.s, scene.cam);
  scene.r.shadowMap.needsUpdate = false;
  const keep = new Set<Thing>();
  for (const thing of seen) thing.traverse((o) => keep.add(o));
  const hidden: Thing[] = [];
  scene.s.traverse((o) => {
    if (!(o.isMesh || o.isSprite || (o as { isPoints?: boolean }).isPoints) || keep.has(o) || !o.visible) return;
    o.visible = false;
    hidden.push(o);
  });
  const result = take();
  for (const o of hidden) o.visible = true;
  return result;
};

const average = (): Omit<Shot, "near"> => {
  const { w, h } = view;
  const color = new Float32Array(w * h * 3);
  const cover = new Float32Array(w * h);
  for (let y = 0; y < h; y++)
    for (let x = 0; x < w; x++) {
      let a = 0;
      const sum = [0, 0, 0];
      for (let j = 0; j < FINE; j++)
        for (let i = 0; i < FINE; i++) {
          const p = ((h * FINE - 1 - (y * FINE + j)) * w * FINE + x * FINE + i) * 4;
          a += raw[p + 3] as number;
          for (let c = 0; c < 3; c++) sum[c] = (sum[c] as number) + (raw[p + c] as number);
        }
      const at = y * w + x;
      cover[at] = a / 255 / FINE / FINE;
      // What is drawn comes multiplied by how much it covers
      if (a) for (let c = 0; c < 3; c++) color[at * 3 + c] = Math.min(255, ((sum[c] as number) / a) * 255);
    }
  return { box: view, color, cover };
};

const depth = new MeshDepthMaterial({ depthPacking: RGBADepthPacking });
/** Everything fits between this much closer to the camera than the center of the base, and this much farther. */
const DEEP = 2.7;
/** From 2, the farthest, to 255, the closest. 0 is nothing, and 1 is what only shows over the background. */
const closeness = (): Uint8Array => {
  const { w, h } = view;
  // Without smoothing: halfway between two distances there is nothing
  const target = new WebGLRenderTarget(w * FINE, h * FINE);
  scene.s.overrideMaterial = depth;
  scene.r.setRenderTarget(target);
  scene.r.render(scene.s, scene.cam);
  scene.r.readRenderTargetPixels(target, 0, 0, w * FINE, h * FINE, raw);
  scene.r.setRenderTarget(null);
  scene.s.overrideMaterial = null;
  target.dispose();
  const near = new Uint8Array(w * h);
  const center = scene.cam.position.length();
  const { near: n, far: f } = scene.cam as unknown as { near: number; far: number };
  for (let y = 0; y < h; y++)
    for (let x = 0; x < w; x++) {
      let best = 0;
      for (let j = 0; j < FINE; j++)
        for (let i = 0; i < FINE; i++) {
          const p = ((h * FINE - 1 - (y * FINE + j)) * w * FINE + x * FINE + i) * 4;
          const [r, g, b, a] = raw.subarray(p, p + 4) as unknown as [number, number, number, number];
          const packed = (r / 256 ** 4 + g / 256 ** 3 + b / 256 ** 2 + a / 256) * (256 / 255);
          if (!packed) continue;
          const away = (n * f) / (f - packed * (f - n));
          best = Math.max(best, 2 + 253 * (0.5 - (away - center) / (DEEP * 2)));
        }
      near[y * w + x] = Math.max(0, Math.min(255, Math.round(best)));
    }
  return near;
};

const shoot = (seen: Thing[], box = boxOf(seen)): Shot => {
  look(box);
  return isolate(seen, () => {
    scene.r.render(scene.s, scene.cam);
    read();
    return { ...average(), near: closeness() };
  });
};

/* ---------- From colors to a number per pixel ---------- */

/** A layer before choosing its colors. `values` holds one color, or one for each cloth color, side by side. */
interface Layer {
  x: number;
  y: number;
  w: number;
  h: number;
  near: Uint8Array;
  values: Float32Array;
  index: Uint8Array;
}

/** Keeps the box that has something. What is half covered goes behind everything, already mixed with the background. */
function trim(shots: Shot[]): Layer {
  const [first] = shots as [Shot];
  const { box } = first;
  let [x0, y0, x1, y1] = [WIDTH, HEIGHT, -1, -1];
  for (let i = 0; i < first.cover.length; i++) {
    if ((first.cover[i] as number) < 0.04) continue;
    const x = i % box.w;
    const y = (i / box.w) | 0;
    x0 = Math.min(x0, x);
    x1 = Math.max(x1, x);
    y0 = Math.min(y0, y);
    y1 = Math.max(y1, y);
  }
  const w = Math.max(0, x1 - x0 + 1);
  const h = Math.max(0, y1 - y0 + 1);
  const size = shots.length * 3;
  const layer: Layer = {
    x: w && x0 + box.x,
    y: h && y0 + box.y,
    w,
    h,
    near: new Uint8Array(w * h),
    values: new Float32Array(w * h * size),
    index: new Uint8Array(w * h),
  };
  for (let y = 0; y < h; y++)
    for (let x = 0; x < w; x++) {
      const from = (y + y0) * box.w + x + x0;
      const to = y * w + x;
      const cover = first.cover[from] as number;
      if (cover < 0.04) continue;
      const solid = cover >= 0.5;
      layer.near[to] = solid ? Math.max(2, first.near[from] as number) : 1;
      const k = solid ? 1 : cover * 2;
      for (const [s, shot] of shots.entries())
        for (let c = 0; c < 3; c++)
          layer.values[to * size + s * 3 + c] =
            (shot.color[from * 3 + c] as number) * k + (PAGE[c] as number) * (1 - k);
    }
  return layer;
}

/** Picks the `count` colors that best tell the layers apart (k-means), and gives each pixel the number of its own. */
async function choose(layers: Layer[], size: number, start: number, count: number): Promise<Float32Array> {
  const samples: number[][] = [];
  let total = 0;
  for (const { near } of layers) for (const n of near) if (n) total++;
  const odds = Math.min(1, 24_000 / total);
  for (const { near, values } of layers)
    for (let i = 0; i < near.length; i++)
      if (near[i] && random() < odds) samples.push(Array.from(values.subarray(i * size, (i + 1) * size)));
  const far = (a: ArrayLike<number>, at: number, b: ArrayLike<number>, bt: number, most: number) => {
    let d = 0;
    for (let c = 0; c < size && d < most; c++) d += ((a[at + c] as number) - (b[bt + c] as number)) ** 2;
    return d;
  };
  const centers = new Float32Array(count * size);
  // Each new color starts where the previous ones miss the most
  const miss = new Float64Array(samples.length).fill(Number.POSITIVE_INFINITY);
  let next = samples[0] as number[];
  for (let k = 0; k < count; k++) {
    centers.set(next, k * size);
    let sum = 0;
    for (const [i, s] of samples.entries()) {
      miss[i] = Math.min(miss[i] as number, far(s, 0, centers, k * size, Number.POSITIVE_INFINITY));
      sum += miss[i] as number;
    }
    let r = random() * sum;
    next =
      samples.find((_, i) => {
        r -= miss[i] as number;
        return r <= 0;
      }) ?? (samples[0] as number[]);
  }
  const closest = (v: ArrayLike<number>, at: number) => {
    let best = 0;
    let least = Number.POSITIVE_INFINITY;
    for (let k = 0; k < count; k++) {
      const d = far(v, at, centers, k * size, least);
      if (d < least) {
        least = d;
        best = k;
      }
    }
    return best;
  };
  for (let round = 0; round < 14; round++) {
    const sum = new Float64Array(count * size);
    const many = new Float64Array(count);
    for (const s of samples) {
      const k = closest(s, 0);
      many[k] = (many[k] as number) + 1;
      for (let c = 0; c < size; c++) sum[k * size + c] = (sum[k * size + c] as number) + (s[c] as number);
    }
    for (let k = 0; k < count; k++)
      if (many[k])
        for (let c = 0; c < size; c++) centers[k * size + c] = (sum[k * size + c] as number) / (many[k] as number);
    await breathe(`Colores ${start}: ${round + 1}`);
  }
  for (const { w, h, near, values, index } of layers) {
    // What each pixel misses is passed on to its neighbors, so the shading doesn't show steps
    for (let y = 0; y < h; y++)
      for (let x = 0; x < w; x++) {
        const i = y * w + x;
        if (!near[i]) continue;
        const k = closest(values, i * size);
        index[i] = start + k;
        for (let c = 0; c < size; c++) {
          const off = Math.max(-24, Math.min(24, (values[i * size + c] as number) - (centers[k * size + c] as number)));
          for (const [dx, dy, part] of [
            [1, 0, 7],
            [-1, 1, 3],
            [0, 1, 5],
            [1, 1, 1],
          ] as const) {
            const to = i + dy * w + dx;
            if (x + dx < 0 || x + dx >= w || y + dy >= h || !near[to]) continue;
            values[to * size + c] = (values[to * size + c] as number) + (off * part * 0.8) / 16;
          }
        }
      }
  }
  return centers;
}

/* ---------- The whole set ---------- */
const files: Record<string, Layer[]> = {};
const groups = (slot: string) => scene.worn.get(slot)?.groups ?? [];
const palette = new Uint8Array(256 * 3);
palette.set(PAGE);
const cloth: Record<string, Record<string, string>> = {};
const base64 = (bytes: Uint8Array) => {
  let text = "";
  for (let i = 0; i < bytes.length; i += 8192) text += String.fromCharCode(...bytes.subarray(i, i + 8192));
  return btoa(text);
};
const bytes = (values: Float32Array) => Uint8Array.from(values, (v) => Math.max(0, Math.min(255, Math.round(v))));

for (const part of ["hat", "shirt", "pants"] as const) {
  const layers: Layer[] = [];
  for (const { piece } of optionsOf(part)) {
    await breathe(`${part} ${piece}`);
    let box: Box | undefined;
    const shots = CLOTH_COLORS.map((color) => {
      pose({ [part]: piece, [`${part}Color`]: color });
      box ??= boxOf(groups(part));
      return shoot(groups(part), box);
    });
    const layer = trim(shots);
    files[`${part}-${piece}`] = [layer];
    layers.push(layer);
  }
  const [start, count] = CLOTH[part];
  const size = CLOTH_COLORS.length * 3;
  const centers = await choose(layers, size, start, count);
  cloth[part] = Object.fromEntries(
    CLOTH_COLORS.map((color, i) => {
      const own = new Float32Array(count * 3);
      for (let k = 0; k < count; k++) own.set(centers.subarray(k * size + i * 3, k * size + i * 3 + 3), k * 3);
      return [color, base64(bytes(own))];
    }),
  );
}

// The background: the logo, the words, the floor with its shadow, and everything on him that nobody picks
await breathe("El fondo");
pose({});
const always = isolate(
  [
    ...[...scene.worn].filter(([slot]) => slot === "body" || slot === "gloves").flatMap(([, { groups }]) => groups),
    ...(scene as unknown as { world: Thing }).world.children.filter((o) => o.isMesh || o.isSprite),
  ],
  () => {
    scene.floor.visible = true;
    scene.r.setClearColor("#0f2d35", 1);
    scene.r.render(scene.s, scene.cam);
    read();
    const shot = average();
    scene.floor.visible = false;
    scene.r.setClearColor("#000000", 0);
    (scene as unknown as { glow: Thing }).glow.visible = false;
    const near = closeness();
    (scene as unknown as { glow: Thing }).glow.visible = true;
    for (let i = 0; i < near.length; i++) {
      // Only what differs from the background takes space
      const plain = PAGE.every((c, k) => Math.abs((shot.color[i * 3 + k] as number) - c) < 1.6);
      shot.cover[i] = plain && !near[i] ? 0 : 1;
      if (!near[i]) near[i] = 2;
    }
    return { ...shot, near };
  },
);
const fixed: Layer[] = [trim([always])];

const flat = (box: Box, draw: (g: CanvasRenderingContext2D) => void) => {
  const c = document.createElement("canvas");
  c.width = box.w;
  c.height = box.h;
  const g = c.getContext("2d") as CanvasRenderingContext2D;
  draw(g);
  const { data: pixels } = g.getImageData(0, 0, box.w, box.h);
  const N = box.w * box.h;
  const shot: Shot = {
    box,
    color: new Float32Array(N * 3),
    cover: new Float32Array(N),
    near: new Uint8Array(N).fill(3),
  };
  for (let i = 0; i < N; i++) {
    const a = (pixels[i * 4 + 3] as number) / 255;
    shot.cover[i] = a > 0.02 ? 1 : 0;
    for (let k = 0; k < 3; k++)
      shot.color[i * 3 + k] = (pixels[i * 4 + k] as number) * a + (PAGE[k] as number) * (1 - a);
  }
  return trim([shot]);
};
const logo = new Image();
logo.src = `data:image/svg+xml,${encodeURIComponent(
  LOGO.horizontal("#f4ead6", "#e2ae54").replace(
    "<svg",
    '<svg xmlns="http://www.w3.org/2000/svg" width="1080" height="226"',
  ),
)}`;
await logo.decode();
fixed.push(
  // Some chats cut the picture to the square in the middle, so everything that matters fits in there
  flat({ x: 330, y: 14, w: 540, h: 113 }, (g) => {
    g.imageSmoothingQuality = "high";
    g.drawImage(logo, 0, 0, 540, 113);
  }),
  flat({ x: 400, y: 584, w: 400, h: 44 }, (g) => {
    g.font = '30px "Bagel Fat One"';
    const [start, end] = ["Se quema a las doce ", "del 31"];
    const left = (400 - g.measureText(start + end).width) / 2;
    g.fillStyle = "#f4ead6";
    g.fillText(start, left, 29);
    g.fillStyle = "#e2ae54";
    g.fillText(end, left + g.measureText(start).width, 29);
  }),
);
files.background = [...fixed];

const single = async (name: string, doll: Partial<Doll>, slot: string) => {
  await breathe(name);
  pose(doll);
  const layer = trim([shoot(groups(slot))]);
  files[name] = [layer];
  fixed.push(layer);
};
await single("hat-none", { hat: "none" }, "hat");
for (const part of ["face", "hair", "shoes"] as Part[])
  for (const { piece } of optionsOf(part)) await single(`${part}-${piece}`, { [part]: piece }, part);
for (const { piece } of optionsOf("props")) await single(`props-${piece}`, { props: [piece] }, `prop ${piece}`);
await single("sign", { sign: " " }, "sign");
const board = files.sign?.[0] as Layer;

const NOTHING: Layer = {
  x: 0,
  y: 0,
  w: 0,
  h: 0,
  near: new Uint8Array(),
  values: new Float32Array(),
  index: new Uint8Array(),
};
for (const type of Object.keys(POWDER)) {
  await breathe(type);
  const gifts = Array.from({ length: SPOTS }, () => ({ type }));
  // The first carga cerrada hangs from his neck, so none of them ever stands on the first spot
  const hangs = type === "strip";
  if (hangs) await single("gunpowder-drape", { gifts: [{ type }] }, "gift 0");
  pose({ gifts });
  const layers = gifts.map((_, i) => (hangs && !i ? NOTHING : trim([shoot(groups(`gift ${i}`))])));
  files[`gunpowder-${type}`] = layers;
  fixed.push(...layers);
}

const centers = await choose(fixed, 3, ...FIXED);
palette.set(bytes(centers), FIXED[0] * 3);

/* ---------- The sign ---------- */
await breathe("El cartel");
pose({ sign: " " });
look({ x: 0, y: 0, w: WIDTH, h: HEIGHT });
// Where the four corners of its face end up on the card, to know which point of it each pixel shows
const face = (scene.sign.children[0] as unknown as { children: unknown[] }).children.find(
  (o) => (o as { userData: { plain?: number } }).userData.plain,
) as { localToWorld(v: unknown): Vector };
const corner = (x: number, y: number) => {
  const p = face.localToWorld(new Vector3(x, y, 0)).project(scene.cam);
  return [((p.x + 1) / 2) * WIDTH, ((1 - p.y) / 2) * HEIGHT] as const;
};
const corners = [corner(-0.65, 0.41), corner(0.65, 0.41), corner(0.65, -0.41), corner(-0.65, -0.41)];

/** Every letter that fits on a sign, white on black, in one strip. */
const LETTERS = Array.from({ length: 0x100 - 0x20 }, (_, i) => String.fromCodePoint(0x20 + i))
  .filter((c) => /[\p{L}\p{N}\p{P}\p{S} ]/u.test(c))
  .concat(["“", "”", "‘", "’", "…", "–", "—"]);
const SIZE = 48;
const TALL = 72;
const pen = document.createElement("canvas").getContext("2d") as CanvasRenderingContext2D;
const font = `${SIZE}px "Permanent Marker", "Marker Felt", sans-serif`;
pen.font = font;
const PAD = 6;
const letters: Record<string, [x: number, width: number]> = {};
let wide = 0;
for (const c of LETTERS) {
  const width = pen.measureText(c).width;
  letters[c] = [wide + PAD, Math.round(width * 100) / 100];
  wide += Math.ceil(width) + PAD * 2;
}
pen.canvas.width = wide;
pen.canvas.height = TALL;
pen.font = font;
pen.textBaseline = "middle";
pen.fillStyle = "#fff";
for (const c of LETTERS) pen.fillText(c, letters[c]?.[0] as number, TALL / 2);
const strip = pen.getImageData(0, 0, wide, TALL).data;
const ink = new Uint8Array(wide * TALL);
for (let i = 0; i < ink.length; i++) ink[i] = strip[i * 4 + 3] as number;

// The inks as they look on him: the cardboard, measured, and each ink darkened the way the cardboard is
const paper = [0, 0, 0];
{
  const cx = Math.round(corners.reduce((s, [x]) => s + x, 0) / 4) - board.x;
  const cy = Math.round(corners.reduce((s, [, y]) => s + y, 0) / 4) - board.y;
  const k = ((cy - 14) * board.w + cx - 30) as number;
  const at = (board.index[k] as number) * 3;
  for (let c = 0; c < 3; c++) paper[c] = palette[at + c] as number;
}
const plain = [0xd9, 0xc1, 0x92];
for (const [n, color] of [
  [0x9c, 0x1f, 0x1b],
  [0x1f, 0x3d, 0x7a],
].entries())
  for (let k = 0; k < INKS; k++)
    for (let c = 0; c < 3; c++) {
      const lit = ((color[c] as number) * (paper[c] as number)) / (plain[c] as number);
      palette[(SIGN + n * INKS + k) * 3 + c] = Math.round(
        (paper[c] as number) + ((lit - (paper[c] as number)) * (k + 1)) / INKS,
      );
    }

/* ---------- The sky ---------- */
// The same street and the same lanterns as on his page, with a few wishes and with many
pose({});
look({ x: 0, y: 0, w: WIDTH, h: HEIGHT });
const lanterns = new Wishes(scene) as unknown as {
  papers: Thing;
  halos: Thing;
  list: unknown[];
  shown: boolean;
  warmth: number;
  low: number;
  him: { cx: number; half: number };
  measure(): void;
  home(one: { side: number }, rank: number, into: Vector3): Vector3;
  show(names: number[]): void;
  step(seconds: number): void;
};
// They keep away from the logo, and the third one floats further out instead of higher: the picture isn't tall
Object.assign(lanterns, { top: 127 / HEIGHT, wide: 540 / WIDTH });
const { home } = lanterns;
lanterns.home = (one, rank, into) =>
  rank === 2 ? into.set(3.1 * one.side, 3.75, -0.7) : home.call(lanterns, one, rank, into);
const skies: Record<string, string> = {};
const nights: Record<string, Uint8Array> = {};
for (const count of SKIES) {
  await breathe(`El cielo con ${count}`);
  Object.assign(lanterns, { list: [], shown: false, turns: 0 });
  // Any wishes would do. With these ones, the first lanterns have different shapes and colors
  lanterns.show(Array.from({ length: count }, (_, i) => FIRST + i));
  lanterns.step(0);
  lanterns.measure();
  const { low, him, warmth } = lanterns;
  const street = document.createElement("canvas");
  street.width = WIDTH;
  street.height = HEIGHT;
  const g = street.getContext("2d") as CanvasRenderingContext2D;
  paintSky(g, WIDTH, HEIGHT, { low, warmth, middle: him.cx, unit: (him.half / 1.45) * WIDTH });
  const behind = g.getImageData(0, 0, WIDTH, HEIGHT).data;
  isolate([lanterns.papers, lanterns.halos], () => {
    scene.r.render(scene.s, scene.cam);
    read();
  });
  const values = new Float32Array(WIDTH * HEIGHT * 3);
  let last = 0;
  for (let i = 0; i < WIDTH * HEIGHT; i++) {
    const [x, y] = [i % WIDTH, (i / WIDTH) | 0];
    const sum = [0, 0, 0, 0];
    for (let s = 0; s < FINE * FINE; s++) {
      const p = ((HEIGHT * FINE - 1 - (y * FINE + ((s / FINE) | 0))) * WIDTH * FINE + x * FINE + (s % FINE)) * 4;
      for (let c = 0; c < 4; c++) sum[c] = (sum[c] as number) + (raw[p + c] as number) / FINE / FINE;
    }
    for (let c = 0; c < 3; c++) {
      const color = (sum[c] as number) + (behind[i * 4 + c] as number) * (1 - (sum[3] as number) / 255);
      values[i * 3 + c] = Math.min(255, color);
      if (Math.abs(color - (PAGE[c] as number)) > 1.6) last = y;
    }
  }
  // Below the street it is already the plain color of the page
  const h = last + 1;
  const night: Layer = {
    x: 0,
    y: 0,
    w: WIDTH,
    h,
    near: new Uint8Array(WIDTH * h).fill(2),
    values: values.slice(0, WIDTH * h * 3),
    index: new Uint8Array(WIDTH * h),
  };
  skies[count] = base64(bytes(await choose([night], 3, ...SKY)));
  nights[`sky-${count}`] = night.index;
}

/* ---------- Saving ---------- */
const pack = (layers: Layer[]) => {
  const head = new Uint16Array(1 + layers.length * 4);
  head[0] = layers.length;
  const parts: Uint8Array[] = [];
  for (const [i, { x, y, w, h, index, near }] of layers.entries()) {
    head.set([x, y, w, h], 1 + i * 4);
    parts.push(index, near);
  }
  const all = new Uint8Array(head.byteLength + parts.reduce((sum, p) => sum + p.length, 0));
  all.set(new Uint8Array(head.buffer));
  let at = head.byteLength;
  for (const p of parts) {
    all.set(p, at);
    at += p.length;
  }
  return base64(all);
};
const output: Record<string, string> = Object.fromEntries(
  Object.entries(files).map(([name, layers]) => [`${name}.bin`, pack(layers)]),
);
output["letters.bin"] = base64(ink);
for (const [name, index] of Object.entries(nights)) output[`${name}.bin`] = base64(index);
// Changes when anything in the picture does, so nobody goes on showing a saved one
const all = await crypto.subtle.digest("SHA-256", new TextEncoder().encode(JSON.stringify(output) + base64(palette)));
const version = [...new Uint8Array(all, 0, 4)].map((byte) => byte.toString(16).padStart(2, "0")).join("");
output["card.json"] = btoa(
  JSON.stringify({
    version,
    palette: base64(palette),
    cloth: Object.fromEntries(
      Object.entries(cloth).map(([part, colors]) => [part, { start: CLOTH[part as "hat"][0], colors }]),
    ),
    sky: { start: SKY[0], colors: skies },
    sign: { corners, inks: [SIGN, SIGN + INKS], shades: INKS },
    letters: { size: SIZE, pad: PAD, wide, tall: TALL, at: Object.fromEntries(Object.entries(letters)) },
  }).replace(/[\u0080-\uffff]/g, (c) => `\\u${c.charCodeAt(0).toString(16).padStart(4, "0")}`),
);
scene.r.dispose();
scene.r.forceContextLoss();
if (data) data.textContent = JSON.stringify(output);
await breathe(`${Object.keys(output).length} archivos`);
