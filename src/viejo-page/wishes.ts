import { paintSky, Wishes } from "../../design/doll.js";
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
type Spot = Record<"x" | "y" | "w" | "h", number>;

/** Seconds that he takes to step aside for the sky, and that the sky stays after the lantern is up. */
const MOVE = 0.9;
const STAY = 1.6;
/** The whole viejo, with room for the lanterns at his sides. */
const ALL = { tall: 5.2, wide: 4.75, y: 1.55 };
const smooth = (x: number) => x * x * (3 - 2 * x);

/**
 * The sky of the wishes: a paper lantern for each one, over a street at night that gets warmer with every wish. The
 * drawing covers the whole first screen, and he stays in his spot. The words are not here: the server keeps them until
 * midnight.
 */
export function mountWishes(app: App): View {
  const { scene } = app;
  const slot = document.querySelector<HTMLElement>("#doll");
  const page = slot?.closest<HTMLElement>(".viejo");
  if (!scene || !slot || !page) return { paint() {} };

  const lanterns = new Wishes(scene) as unknown as Lanterns;
  const canvas = scene.r.domElement;
  const back = el("canvas", { class: "sky", "aria-hidden": "true" });
  page.prepend(back);
  page.classList.add("with-sky");

  /* ---------- The room: the whole first screen ---------- */
  let whole = { width: 1, height: 1 };
  let home: Spot = { x: 0, y: 0, w: 1, h: 1 };
  /** 0 is his spot on the page, and 1 is lower and with the whole sky above him. */
  let aside = 0;
  let going = 0;
  const arrange = () => {
    const show = { x: 0, y: whole.height * 0.36, w: whole.width, h: whole.height * 0.56 };
    const k = smooth(aside);
    const at = (key: keyof Spot) => home[key] + (show[key] - home[key]) * k;
    scene.setRoom({ ...whole, x: at("x"), y: at("y"), w: at("w"), h: at("h") });
  };
  const measure = () => {
    const [all, spot] = [page.getBoundingClientRect(), slot.getBoundingClientRect()];
    if (!spot.width || !spot.height) return;
    whole = { width: all.width, height: Math.min(all.height, Math.max(innerHeight, spot.bottom - all.top)) };
    home = { x: spot.left - all.left, y: spot.top - all.top, w: spot.width, h: spot.height };
    Object.assign(canvas.style, {
      left: `${-home.x}px`,
      top: `${-home.y}px`,
      width: `${whole.width}px`,
      height: `${whole.height}px`,
    });
    Object.assign(back.style, { width: `${whole.width}px`, height: `${whole.height}px` });
    // The box of what is written over the sky, and not of the whole header, which is wider
    const words = document.createRange();
    words.selectNodeContents(page.querySelector("header") ?? page);
    const box = words.getBoundingClientRect();
    lanterns.top = Math.max(0, box.bottom - all.top) / whole.height;
    lanterns.wide = box.width / whole.width;
    arrange();
    scene.draw();
  };

  /* ---------- The street behind him ---------- */
  let painted = "";
  let sharp = false;
  const street = () => {
    lanterns.measure();
    const { low, him, warmth } = lanterns;
    const look = [low, him.cx, him.half, warmth * 0.4, whole.width / 1e4, whole.height / 1e4]
      .map((n) => n.toFixed(3))
      .join();
    if (look === painted && sharp) return;
    // While something changes, with fewer pixels
    sharp = look === painted;
    painted = look;
    const dpr = sharp ? Math.min(2, devicePixelRatio || 1) : 1;
    back.width = whole.width * dpr;
    back.height = whole.height * dpr;
    const pen = back.getContext("2d");
    if (!pen) return;
    paintSky(pen, back.width, back.height, { low, middle: him.cx, unit: (him.half / 1.45) * back.width, warmth });
  };

  /* ---------- Writing one ---------- */
  const signed = el("p", { class: "wisher", hidden: true });
  page.append(signed);
  let mine: Lanterns["list"][number] | undefined;
  let left = 0;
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
      if (aside !== going) {
        const by = seconds / MOVE;
        aside = going > aside ? Math.min(1, aside + by) : Math.max(0, aside - by);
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
          signed.style.translate = `${((at.x + 1) / 2) * whole.width}px ${((1 - at.y) / 2) * whole.height}px`;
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
