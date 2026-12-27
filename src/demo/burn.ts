import { drawBurn } from "../burn/drawBurn";

const find = <T extends Element>(selector: string) => document.querySelector(selector) as T;
const ctx = find<HTMLCanvasElement>("#canvas").getContext("2d");
const elapsed = find<HTMLInputElement>("#elapsed");
const gunpowder = find<HTMLInputElement>("#gunpowder");
const reducedMotion = find<HTMLInputElement>("#reduced-motion");

function draw() {
  if (!ctx) return;
  drawBurn(ctx, {
    elapsed: elapsed.valueAsNumber,
    gunpowder: gunpowder.valueAsNumber,
    seed: 1,
    reducedMotion: reducedMotion.checked,
  });
}

for (const control of [elapsed, gunpowder, reducedMotion]) control.addEventListener("input", draw);
draw();
