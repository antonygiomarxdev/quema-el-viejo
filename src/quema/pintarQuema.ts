export const QUEMA_MS = 90_000;

export interface Cuadro {
  /** De 0 a QUEMA_MS. */
  avance: number;
  polvora: number;
  /** Mismo número, mismo dibujo en todos los teléfonos. */
  semilla: number;
  /** Sin destellos, para quien pide menos movimiento. */
  suave: boolean;
}

/**
 * Dibuja un cuadro de la quema. De relleno: una bola que crece.
 * La explosión de verdad es la tarea 4 del repo.
 */
export function pintarQuema(ctx: CanvasRenderingContext2D, { avance, polvora }: Cuadro) {
  const { width, height } = ctx.canvas;
  const progreso = Math.min(Math.max(avance / QUEMA_MS, 0), 1);
  ctx.clearRect(0, 0, width, height);
  ctx.fillStyle = "#ffb454";
  ctx.beginPath();
  ctx.arc(width / 2, height / 2, progreso * (60 + polvora), 0, Math.PI * 2);
  ctx.fill();
}
