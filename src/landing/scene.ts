import { DollScene } from "../../design/doll.js";
import type { Doll } from "../viejo";
import { HERO_DOLL, POWDER_DOLL, SHOWCASE } from "./dolls";

/** Lo que la portada usa de la escena 3D de design/doll.js. */
interface Scene {
  frame: { tall: number; wide: number; y: number; tilt?: number };
  spin: number;
  spinTarget: number;
  zoom: number;
  reducedMotion: boolean;
  r: { dispose(): void; forceContextLoss(): void };
  setDoll(doll: Doll, bounce?: boolean): void;
  setLight(name: "waiting" | "midnight" | "dawn"): void;
  applyLight(amount: number): void;
  resize(width: number, height: number, dpr?: number): void;
  frameCamera(): void;
  explode(gifts: Doll["gifts"]): void;
  step(seconds: number): void;
  draw(): void;
  start(): void;
  stop(): void;
  reset(): void;
  enableSpin(element: Element): void;
}

const createScene = (canvas: HTMLCanvasElement, options = {}) => new DollScene(canvas, options) as unknown as Scene;

/** Pone un viejo en 3D y lo pausa cuando no se ve. Falla si el teléfono no puede con el 3D. */
export function mountDoll(slot: HTMLElement, doll: Doll = HERO_DOLL) {
  const canvas = document.createElement("canvas");
  canvas.className = "live";
  canvas.setAttribute("role", "img");
  canvas.setAttribute("aria-label", "El viejo en 3D, sentado en su mecedora");
  const scene = createScene(canvas);
  scene.frame = { tall: 5.35, wide: 4.7, y: 2.2 };
  scene.setDoll(doll, false);
  scene.setLight("waiting");
  slot.append(canvas);
  scene.enableSpin(slot);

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

/** Saca las fotos de los viejos de ejemplo, una por una para no trabar el teléfono. */
export async function takePhotos() {
  const canvas = document.createElement("canvas");
  const scene = createScene(canvas, { photo: 1 });
  scene.reducedMotion = false;
  scene.resize(480, 600, 1);

  const show = (names: string[]) => {
    scene.draw();
    const url = canvas.toDataURL("image/png");
    for (const name of names) {
      for (const img of document.querySelectorAll<HTMLImageElement>(`[data-photo="${name}"]`)) img.src = url;
    }
    return new Promise((resolve) => setTimeout(resolve, 30));
  };

  scene.frame = { tall: 6, wide: 4.7, y: 2.35 };
  scene.setLight("waiting");
  scene.applyLight(1);
  for (const [i, { doll }] of SHOWCASE.entries()) {
    scene.setDoll(doll, false);
    scene.spin = scene.spinTarget = i % 2 ? 0.34 : -0.36;
    scene.step(0.001);
    await show(i === 1 ? ["showcase-1", "dress"] : [`showcase-${i}`]);
  }

  scene.spin = scene.spinTarget = -0.42;
  scene.frame = { tall: 3.5, wide: 2.9, y: 3.0, tilt: 0.08 };
  scene.setDoll(POWDER_DOLL, false);
  scene.step(0.001);
  await show(["powder"]);

  scene.setDoll(HERO_DOLL, false);
  scene.explode([]);
  for (let i = 0; i < 30; i++) scene.step(1 / 30);
  scene.setLight("midnight");
  scene.applyLight(1);
  scene.zoom = 1;
  scene.frame = { tall: 6.7, wide: 4.9, y: 2.75 };
  scene.frameCamera();
  await show(["burn"]);

  scene.reset();
  scene.r.dispose();
  scene.r.forceContextLoss();
}
