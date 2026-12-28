import { BURN_MS } from "../clock";

export interface BurnFrame {
  /** De 0 a BURN_MS. */
  elapsed: number;
  gunpowder: number;
  /** Mismo número, mismo dibujo en todos los teléfonos. */
  seed: number;
  /** Sin destellos, para quien pide menos movimiento. */
  reducedMotion: boolean;
}

/**
 * Dibuja un cuadro de la quema. De relleno: una bola que crece.
 * La explosión de verdad es la tarea 4 del repo.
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
