import { POWDER, programOf } from "../../design/doll.js";
import { type Part, REPEATABLE_PARTS, WEARABLE_PARTS } from "../contract";
import { HERO_DOLL, POWDER_DOLL, SHOWCASE } from "../landing/dolls";
import { createScene, type Scene } from "../landing/scene";
import type { Doll } from "../viejo";
import { optionsOf } from "../viejo-page/names";

/** The photos are saved files: taking them on each phone froze it. `scripts/photos.mjs` reads them from this page. */
const WIDTH = 880;
const HEIGHT = 1040;
/** Three times the size they are shown at, for sharp phones. */
const PIECE = 144;
/** Seconds after the blast for its photo. */
const AFTER_BLAST = 1.1;

// The same numbers every time, so the photos only change when the viejo does
let seed = 2026;
Math.random = () => {
  seed = (seed * 16807) % 2147483647;
  return seed / 2147483647;
};

const page = document.querySelector<HTMLElement>("#photos");
const data = document.querySelector<HTMLElement>("#data");
const files: Record<string, string> = {};
const save = (name: string, url: string) => {
  files[name] = url;
  const image = new Image();
  image.src = url;
  image.alt = name;
  page?.append(image);
};

const canvas = document.createElement("canvas");
const scene = createScene(canvas, { photo: 1 });

const toWebp = async (png: string) => {
  const image = new Image();
  image.src = png;
  await image.decode();
  const copy = document.createElement("canvas");
  copy.width = image.width;
  copy.height = image.height;
  copy.getContext("2d")?.drawImage(image, 0, 0);
  return copy.toDataURL("image/webp", 0.9);
};

const pose = (doll: Doll, spin: number, frame: Scene["frame"]) => {
  scene.setDoll(doll, false);
  scene.spin = scene.spinTarget = spin;
  scene.frame = frame;
  scene.eye = null;
  scene.step(0.001);
};
const shoot = (name: string) => {
  scene.draw();
  save(name, canvas.toDataURL("image/webp", 0.86));
};

await document.fonts.load('40px "Permanent Marker"');
scene.resize(WIDTH, HEIGHT, 1);
for (const [i, { doll }] of SHOWCASE.entries()) {
  pose(doll, i % 2 ? 0.36 : -0.38, { tall: 4.6, wide: 4.5, y: 1.55 });
  shoot(`landing/showcase-${i}`);
}
pose(HERO_DOLL, -0.38, { tall: 3.2, wide: 2.9, y: 2.2 });
shoot("landing/dress");
pose(POWDER_DOLL, 0.3, { tall: 4.4, wide: 4.5, y: 1.3 });
shoot("landing/powder");

// What is on the page while the 3D loads: the same viejo in the same place, and the empty sidewalk for any other one.
// They show a bit more on each side, so nothing is cut in a wider slot. See Poster.astro
const [wide, tall] = [760, 832];
const [left, top] = [wide / 8, tall / 8];
scene.resize(wide + left * 2, tall + top * 2, 1);
scene.cam.setViewOffset(wide, tall, -left, -top, wide + left * 2, tall + top * 2);
pose(HERO_DOLL, -0.38, { tall: 5.2, wide: 4.75, y: 1.55 });
shoot("landing/hero");
scene.body.visible = false;
pose({ ...HERO_DOLL, gifts: [] }, -0.38, { tall: 5.2, wide: 4.75, y: 1.55 });
shoot("landing/sidewalk");
scene.body.visible = true;
scene.cam.clearViewOffset();
scene.resize(WIDTH, HEIGHT, 1);

for (const part of [...WEARABLE_PARTS, ...REPEATABLE_PARTS] as Part[])
  for (const { piece } of optionsOf(part)) {
    const photo = scene.photo(part, piece, part === "hat" ? "bone" : "brick", PIECE);
    if (photo) save(`pieces/${part}-${piece}`, await toWebp(photo));
  }

// Almost a second after the blast, with the pieces in the air
pose(HERO_DOLL, -0.38, { tall: 4.4, wide: 4.5, y: 1.3 });
scene.explode([], { seed: "photo" });
const seconds = programOf([], POWDER).boom + AFTER_BLAST;
for (let i = 0; i < seconds * 30; i++) scene.step(1 / 30);
scene.frame = { tall: 5.6, wide: 5.2, y: 2 };
scene.eye = null;
scene.step(0.001);
shoot("landing/burn");

scene.r.dispose();
scene.r.forceContextLoss();
if (data) data.textContent = JSON.stringify(files);
