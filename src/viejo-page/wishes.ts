import { paintSky, Wishes } from "../../design/doll.js";
import { now as serverNow } from "../clock";
import { NICARAGUA_MIDNIGHT } from "../contract";
import { el } from "../el";
import type { App, View } from "./app";

type Point = { x: number; y: number; clone(): Point; project(camera: unknown): Point };
/** What this file uses from design/doll/wishes.js. */
type Lanterns = {
  list: { name: number | null; pos: Point | null }[];
  warmth: number;
  low: number;
  top: number;
  wide: number;
  him: { cx: number; half: number };
  measure(): void;
  show(names: number[]): void;
  write(text: string, author: string, from: [number, number]): number;
};
const SPOT = ["x", "y", "w", "h"] as const;
type Spot = Record<(typeof SPOT)[number], number>;

/** Seconds that he takes to step aside for the sky, and that the sky stays after the lantern is up. */
const MOVE = 0.9;
const STAY = 1.6;
/** How quickly he glides to his spot when the page around him changes. */
const GLIDE = 7;
/** The whole viejo, with room for the lanterns at his sides. */
const ALL = { tall: 5.2, wide: 4.75, y: 1.55 };
/** Seconds that a lantern may still be on its way once he is back in his spot, if someone skipped the rest. */
const RISEN = 6;
/** How awake the volcano is, from 0 to 1, by how many nights are left: people can tell that something is coming. */
const SMOKE = [1, 0.75, 0.5, 0.25];
export const smokeAt = (time: number) => SMOKE[Math.floor((NICARAGUA_MIDNIGHT - time) / 86_400_000)] ?? 0;
const smooth = (x: number) => x * x * (3 - 2 * x);

/**
 * The sky of the wishes: a paper lantern for each one, over a street at night that gets warmer with every wish. The
 * drawing covers the whole first screen, and he stays in his spot. The words are not here: the server keeps them until
 * midnight.
 */
export function mountWishes(app: Pick<App, "scene" | "worn" | "write">): View {
  const { scene } = app;
  const slot = document.querySelector<HTMLElement>("#doll");
  const page = slot?.closest<HTMLElement>(".viejo");
  if (!scene || !slot || !page) return { paint() {} };

  const lanterns = new Wishes(scene) as unknown as Lanterns;
  const canvas = scene.r.domElement;

  const [cold, warm] = [el("canvas"), el("canvas")];
  const town = el("div", { class: "town" }, cold, warm);
  const back = el("div", { class: "sky", "aria-hidden": "true" }, town);
  page.prepend(back);
  page.classList.add("with-sky");

  /* ---------- The room: the whole first screen ---------- */
  let whole = { width: 1, height: 1 };
  let home: Spot = { x: 0, y: 0, w: 1, h: 1 };
  /** How far he still is from his spot, after the page around him changed. He glides there. */
  let off: Spot = { x: 0, y: 0, w: 0, h: 0 };
  /** 0 is his spot on the page, and 1 is lower and with the whole sky above him. */
  let aside = 0;
  let going = 0;
  let placedAt = 0;
  /** Where the words over the sky end, in pixels. */
  let words = 0;
  /** While a wish rises from the bottom, the drawing reaches the bottom. Otherwise it ends at his feet: it's a third less. */
  let deep = false;
  let tall = 1;
  const arrange = () => {
    placedAt = aside;
    deep ||= aside > 0 || going > 0;
    tall = deep ? whole.height : Math.min(whole.height, home.y + home.h);
    if (canvas.style.height !== `${tall}px`) canvas.style.height = `${tall}px`;
    lanterns.top = words / tall;
    const show = { x: 0, y: whole.height * 0.36, w: whole.width, h: whole.height * 0.56 };
    const k = smooth(aside);
    const at = (key: keyof Spot) => {
      const from = home[key] + off[key];
      return from + (show[key] - from) * k;
    };
    scene.setRoom({ width: whole.width, height: tall, x: at("x"), y: at("y"), w: at("w"), h: at("h") });
  };
  const measure = () => {
    // In the burn the drawing is the whole screen, and the street is the one of the 3D
    if (document.body.dataset.burn) {
      canvas.removeAttribute("style");
      scene.setRoom(null);
      scene.resize(slot.clientWidth, slot.clientHeight);
      return scene.draw();
    }
    const [all, spot] = [page.getBoundingClientRect(), slot.getBoundingClientRect()];
    if (!spot.width || !spot.height) return;
    const before = { ...home };
    const same = whole.width === all.width && !scene.reduced;
    whole = { width: all.width, height: Math.min(all.height, Math.max(innerHeight, spot.bottom - all.top)) };
    home = { x: spot.left - all.left, y: spot.top - all.top, w: spot.width, h: spot.height };
    for (const key of SPOT) off[key] = same ? off[key] + before[key] - home[key] : 0;
    Object.assign(canvas.style, {
      left: `${-home.x}px`,
      top: `${-home.y}px`,
      width: `${whole.width}px`,
    });
    Object.assign(back.style, { width: `${whole.width}px`, height: `${whole.height}px` });
    // The box of what is written over the sky, and not of the whole header, which is wider
    const text = document.createRange();
    text.selectNodeContents(page.querySelector("header") ?? page);
    const box = text.getBoundingClientRect();
    words = Math.max(0, box.bottom - all.top);
    lanterns.wide = box.width / whole.width;
    arrange();
    paint();
    street();
    scene.draw();
  };

  /* ---------- The street behind him ---------- */
  /** What the painting covers, counted from where he is on the ground, in units of the 3D. */
  type Cover = { left: number; right: number; up: number; unit: number };
  const DOWN = 1.9; // below, it is already the plain color of the page
  let cover: Cover | undefined;
  const now = () => {
    lanterns.measure();
    const { low, him } = lanterns;
    return { x: him.cx * whole.width, y: low * tall, unit: (him.half / 1.45) * whole.width };
  };
  /** Painted twice, on a cold night and on a warm one, so afterwards nothing is painted again: it only moves and fades. */
  const paint = () => {
    const needs: Cover = { left: 0, right: 0, up: 0, unit: 0 };
    const was = { aside, deep, off };
    off = { x: 0, y: 0, w: 0, h: 0 };
    for (aside of [0, 1]) {
      arrange();
      const { x, y, unit } = now();
      // a bit more, for when the camera moves away
      needs.left = Math.max(needs.left, (x / unit) * 1.25);
      needs.right = Math.max(needs.right, ((whole.width - x) / unit) * 1.25);
      needs.up = Math.max(needs.up, (y / unit) * 1.25);
      needs.unit = Math.max(needs.unit, unit);
    }
    ({ aside, deep, off } = was);
    arrange();
    const fits = (["left", "right", "up"] as const).every((side) => cover && cover[side] >= needs[side] * 0.85);
    if (cover && fits && Math.abs(cover.unit / needs.unit - 1) < 0.1) return;
    cover = needs;
    const [wide, tall] = [needs.left + needs.right, needs.up + DOWN];
    // Sharp, without spending more memory than a photo of the phone's screen
    const dpr = Math.min(2, devicePixelRatio || 1, Math.sqrt(2_600_000 / (wide * tall * needs.unit ** 2)));
    for (const [warmth, one] of [cold, warm].entries()) {
      one.width = wide * needs.unit * dpr;
      one.height = tall * needs.unit * dpr;
      Object.assign(one.style, { width: `${wide * needs.unit}px`, height: `${tall * needs.unit}px` });
      const pen = one.getContext("2d");
      if (pen)
        paintSky(pen, one.width, one.height, {
          low: needs.up / tall,
          middle: needs.left / wide,
          unit: needs.unit * dpr,
          warmth,
          smoke: smokeAt(serverNow()),
        });
    }
  };
  let placed = "";
  const street = () => {
    if (!cover) return;
    const { x, y, unit } = now();
    const k = unit / cover.unit;
    const transform = `translate(${(x - cover.left * unit).toFixed(1)}px, ${(y - cover.up * unit).toFixed(1)}px) scale(${k.toFixed(4)})`;
    if (transform !== placed) town.style.transform = transform;
    placed = transform;
    const light = (1 - (scene.lifted ?? 0)).toFixed(3);
    if (back.style.opacity !== light) back.style.opacity = light;
    const opacity = lanterns.warmth.toFixed(3);
    if (warm.style.opacity !== opacity) warm.style.opacity = opacity;
  };

  /* ---------- Writing one ---------- */
  const signed = el("p", { class: "wisher", hidden: true });
  page.append(signed);
  let mine: Lanterns["list"][number] | undefined;
  let left = 0;
  let rested = 0;
  /** How close the camera was, to go back to it. */
  let closer: typeof scene.frame | undefined;
  const finish = () => {
    left = 0;
    going = 0;
    if (closer) scene.frame = closer;
    closer = undefined;
    document.body.classList.remove("wishing");
    signed.hidden = true;
  };
  app.write = scene.reduced
    ? undefined
    : (text, author, field) => {
        const all = page.getBoundingClientRect();
        const [x, y] = [field.left + field.width / 2 - all.left, field.top + field.height / 2 - all.top];
        deep = true;
        arrange();
        left = lanterns.write(text, author, [x / whole.width, Math.min(0.88, Math.max(0.8, y / whole.height))]) + STAY;
        mine = lanterns.list.find(({ name }) => name === null);
        signed.textContent = author;
        going = 1;
        document.body.classList.add("wishing");
        scrollTo({ top: 0, behavior: "smooth" });
        // Whoever is in a hurry touches the screen and goes on
        setTimeout(() => addEventListener("pointerdown", finish, { once: true }), 900);
      };

  scene.extras.push({
    step(seconds) {
      const by = seconds / MOVE;
      const gliding = SPOT.some((key) => off[key]);
      for (const key of SPOT) off[key] = Math.abs(off[key]) < 0.3 ? 0 : off[key] * Math.exp(-seconds * GLIDE);
      if (aside !== going) aside = going > aside ? Math.min(1, aside + by) : Math.max(0, aside - by);
      if (gliding || aside !== placedAt) arrange();
      rested = deep && !aside && !going ? rested + seconds : 0;
      if (rested > RISEN) {
        rested = 0;
        deep = false;
        arrange();
      }
      if (left > 0) {
        if (scene.frame !== ALL) {
          closer = scene.frame;
          scene.frame = ALL;
        }
        left -= seconds;
        if (left <= 0) finish();
        const at = mine?.pos?.clone();
        if (at) {
          at.y -= 0.62;
          at.project(scene.cam);
          signed.hidden = left > 3 + STAY; // once it is on its way
          signed.style.translate = `${((at.x + 1) / 2) * whole.width}px ${((1 - at.y) / 2) * tall}px`;
        }
      }
      street();
    },
  });
  new ResizeObserver(measure).observe(slot);
  new ResizeObserver(measure).observe(page);
  measure();

  return {
    paint() {
      lanterns.show(
        app
          .worn()
          .filter(({ message }) => message !== undefined)
          .map(({ n }) => n),
      );
    },
  };
}
