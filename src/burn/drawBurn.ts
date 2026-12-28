import { BURN_MS } from "../clock";

export interface BurnFrame {
  /** From 0 to BURN_MS. */
  elapsed: number;
  gunpowder: number;
  /** Same number, same drawing on every phone. */
  seed: number;
  /** No flashes, for people who ask for reduced motion. */
  reducedMotion: boolean;
}

/**
 * Draws one frame of the burn. A placeholder: a growing ball.
 * The real explosion is issue 4 of the repo.
 */
export function drawBurn(ctx: CanvasRenderingContext2D, { elapsed, gunpowder }: BurnFrame) {
  const { width, height } = ctx.canvas;
  const progress = Math.min(Math.max(elapsed / BURN_MS, 0), 1);
  ctx.clearRect(0, 0, width, height);
  ctx.fillStyle = "#ffb454";
  ctx.beginPath();
  ctx.arc(width / 2, height / 2, progress * (60 + gunpowder), 0, Math.PI * 2);
  ctx.fill();
}
