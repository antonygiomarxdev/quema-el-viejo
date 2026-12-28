import { DollScene } from "../../design/doll.js";
import type { Doll } from "../viejo";
import { HERO_DOLL, POWDER_DOLL, SHOWCASE } from "./dolls";

/** Lo que la página usa de la escena 3D de design/doll.js. */
export interface Scene {
  frame: { tall: number; wide: number; y: number };
  eye: Scene["frame"] | null;
  spin: number;
  spinTarget: number;
  r: { dispose(): void; forceContextLoss(): void };
  setDoll(doll: Doll, bounce?: boolean): void;
  resize(width: number, height: number, dpr?: number): void;
  explode(gifts: Doll["gifts"]): number;
  step(seconds: number): void;
  draw(): void;
  start(): void;
  stop(): void;
  greet(): void;
  /** A preview of one gunpowder, without burning anything. */
  show(powder: string, sound?: (name: string) => void): void;
  turnWith(element: Element, tap?: () => void): void;
  photo(part: string, piece: string, color?: string, size?: number): string | null;
}

export const createScene = (canvas: HTMLCanvasElement, options = {}) =>
  new DollScene(canvas, options) as unknown as Scene;

/** Pone un viejo en 3D y lo pausa cuando no se ve. Falla si el teléfono no puede con el 3D. */
export function mountDoll(slot: HTMLElement, doll: Doll = HERO_DOLL) {
  const canvas = document.createElement("canvas");
  canvas.setAttribute("role", "img");
  canvas.setAttribute("aria-label", "El viejo en 3D, sentado en la acera con su cartel");
  const scene = createScene(canvas);
  scene.setDoll(doll, false);
  slot.append(canvas);
  scene.turnWith(slot, () => scene.greet());

  new ResizeObserver(() => {
    scene.resize(slot.clientWidth, slot.clientHeight);
    scene.draw();
  }).observe(slot);

  let visible = true;
  const update = () => (visible && !document.hidden ? scene.start() : scene.stop());
  new IntersectionObserver(([entry]) => {
    visible = entry?.isIntersecting ?? false;
    update();
  }).observe(slot);
  document.addEventListener("visibilitychange", update);
  return scene;
}

/** Cuántos segundos pasan del estallido hasta el final de `explode`. */
const AFTER_BLAST = 5.7;

/** Saca las fotos de los viejos de ejemplo, una por una para no trabar el teléfono. */
export async function takePhotos() {
  const canvas = document.createElement("canvas");
  const scene = createScene(canvas, { photo: 1 });
  scene.resize(440, 520, 1);

  const shoot = (name: string) => {
    scene.draw();
    const url = canvas.toDataURL("image/png");
    for (const img of document.querySelectorAll<HTMLImageElement>(`[data-photo="${name}"]`)) img.src = url;
    return new Promise((resolve) => setTimeout(resolve, 30));
  };
  const pose = (doll: Doll, spin: number, frame: Scene["frame"]) => {
    scene.setDoll(doll, false);
    scene.spin = scene.spinTarget = spin;
    scene.frame = frame;
    scene.eye = null;
    scene.step(0.001);
  };

  for (const [i, { doll }] of SHOWCASE.entries()) {
    pose(doll, i % 2 ? 0.36 : -0.38, { tall: 4.6, wide: 4.5, y: 1.55 });
    await shoot(`showcase-${i}`);
  }
  pose(HERO_DOLL, -0.38, { tall: 3.2, wide: 2.9, y: 2.2 });
  await shoot("dress");
  pose(POWDER_DOLL, 0.3, { tall: 4.4, wide: 4.5, y: 1.3 });
  await shoot("powder");

  // casi un segundo después de reventar, con las piezas en el aire
  const seconds = scene.explode([]) - AFTER_BLAST + 1.1;
  scene.frame = { tall: 5.6, wide: 5.2, y: 2 };
  for (let i = 0; i < seconds * 30; i++) scene.step(1 / 30);
  await shoot("burn");

  scene.r.dispose();
  scene.r.forceContextLoss();
}
