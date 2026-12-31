import { DollScene } from "../../design/doll.js";
import type { Program } from "../burn/captions";
import type { Doll } from "../viejo";
import { HERO_DOLL } from "./dolls";

export interface ExplodeOptions {
  /** What happens when, from `programOf`. */
  program?: Program;
  /** Seconds to midnight, negative before. The scene goes as far as it says: whoever arrives late starts there. */
  clock?: () => number;
  /** The same one gives the same explosion on every phone. */
  seed?: string;
  /** The one that starts, written in the sky. Without it, the scene goes by the phone's date. */
  year?: number;
  sound?: (name: string, loud?: number) => void;
  /** When day breaks. Only a scene that keeps its own time calls it: with `followsClock`, the program says. */
  dawn?: () => void;
}

/** What the page uses from the 3D scene in design/doll.js. */
export interface Scene {
  frame: { tall: number; wide: number; y: number };
  eye: Scene["frame"] | null;
  spin: number;
  spinTarget: number;
  /** Quality step: 0 is everything, 3 is the least. */
  level: number;
  /** Milliseconds between the last two frames drawn. */
  gap: number;
  /** How much of the screen, from 0 to 1, is left free at the bottom for words. */
  below?: number;
  /** Called with the color of the sky every time it changes. */
  onSky?: (color: string) => void;
  /** Called once, when the first good frame is on the canvas. */
  onShown?: () => void;
  /** What stands on the sidewalk: the viejo himself. */
  body: { visible: boolean };
  cam: {
    setViewOffset(width: number, height: number, x: number, y: number, wide: number, tall: number): void;
    clearViewOffset(): void;
  };
  r: {
    domElement: HTMLCanvasElement;
    dispose(): void;
    forceContextLoss(): void;
    getContext(): WebGL2RenderingContext;
    info: { render: { frame: number; calls: number; triangles: number } };
  };
  /** Draws beyond his own spot: `width` by `height` in all, with him in the `w` by `h` that starts at x and y. */
  setRoom(room: null | Record<"width" | "height" | "x" | "y" | "w" | "h", number>): void;
  /** The lanterns of the wishes rise, from 0 (floating around him) to 1 (gone). */
  lift?(risen: number): void;
  /** How much they have risen. */
  lifted?: number;
  /** What moves around him on its own. */
  extras: { step(seconds: number): void }[];
  setDoll(doll: Doll, bounce?: boolean): void;
  /** The first `setDoll`, in short steps so the page never freezes. */
  enter(doll: Doll): Promise<void>;
  resize(width: number, height: number, dpr?: number): void;
  /** The whole night, from the minute before midnight to the ashes. */
  explode(gifts: Doll["gifts"], options?: ExplodeOptions): number;
  setLight(name: "night" | "day"): void;
  /** How much of the fuse has burned, from 0 to 1. */
  setFuse(burned: number): void;
  /** Gets the pieces ready to fly. A few seconds ahead, so nothing is made at midnight. */
  ready(): void;
  /** Whether `explode` goes by its program and its clock. If not, the page sets off each thing at its second. */
  followsClock?: boolean;
  /** Whether it draws the countdown in the sky itself. If not, the page does. */
  countsDown?: boolean;
  step(seconds: number): void;
  draw(): void;
  start(): void;
  stop(): void;
  /** Answers a tap with a gesture, a different one each time. */
  greet(): void;
  /** The phone asks for less motion. */
  reduced: boolean;
  /** A preview of one gunpowder, without burning anything. */
  show(powder: string, sound?: (name: string) => void): void;
  turnWith(element: Element, tap?: () => void): void;
  photo(part: string, piece: string, color?: string, size?: number): string | null;
}

export const createScene = (canvas: HTMLCanvasElement, options = {}) =>
  new DollScene(canvas, options) as unknown as Scene;

/** Milliseconds he takes to greet whoever just arrived. */
const HELLO = 1400;

/** Mounts a viejo in 3D over the still picture of the slot, if it has one, and pauses it when out of view. Throws if the phone can't do 3D. */
export async function mountDoll(slot: HTMLElement, doll: Doll = HERO_DOLL) {
  const canvas = document.createElement("canvas");
  canvas.setAttribute("role", "img");
  canvas.setAttribute("aria-label", "El viejo en 3D, sentado en la acera con su cartel");
  const scene = createScene(canvas);
  scene.onShown = () => {
    canvas.classList.add("shown");
    setTimeout(() => scene.greet(), HELLO); // so nobody takes him for a picture
    setTimeout(() => slot.querySelector(".poster")?.remove(), 1000);
  };
  await scene.enter(doll);
  slot.append(canvas);
  scene.turnWith(slot, () => scene.greet());

  new ResizeObserver(() => {
    scene.resize(slot.clientWidth, slot.clientHeight);
    scene.draw();
  }).observe(slot);
  if (new URLSearchParams(location.search).has("fps")) import("./speedometer").then((it) => it.showSpeed(slot, scene));

  let visible = true;
  const update = () => (visible && !document.hidden ? scene.start() : scene.stop());
  new IntersectionObserver(([entry]) => {
    visible = entry?.isIntersecting ?? false;
    update();
  }).observe(slot);
  document.addEventListener("visibilitychange", update);
  return scene;
}
