import { el } from "../el";
import type { Scene } from "./scene";

const SHOWN_FOR = 2000;

/** What `?fps` shows over the viejo, so whoever sees the page slow can send a picture with the numbers. */
export function showSpeed(slot: HTMLElement, scene: Scene) {
  const note = el("pre", { class: "speed" });
  note.style.cssText =
    "position:absolute;inset:0 auto auto 0;z-index:2;margin:0;padding:8px 10px;border-radius:0 0 10px;" +
    "background:#000a;color:#fff;font:10px/1.5 ui-monospace,monospace;text-align:left;pointer-events:none";
  slot.append(note);

  const gl = scene.r.getContext();
  const canvas = gl.canvas as HTMLCanvasElement;
  const names = gl.getExtension("WEBGL_debug_renderer_info");
  const chip = String(gl.getParameter(names ? names.UNMASKED_RENDERER_WEBGL : gl.RENDERER));
  const known = chip.match(/(Mali|Adreno|PowerVR|Immortalis|Xclipse|Apple|SwiftShader)[^,)(]*/)?.[0] ?? chip;

  let freezes = 0;
  let longest = 0;
  try {
    new PerformanceObserver((list) => {
      for (const { duration } of list.getEntries()) {
        freezes++;
        longest = Math.max(longest, duration);
      }
    }).observe({ type: "longtask", buffered: true });
  } catch {
    // Safari doesn't measure them
  }

  let gaps: number[] = [];
  let last = performance.now();
  let since = last;
  let frame = scene.r.info.render.frame;
  const measure = (now: number) => {
    requestAnimationFrame(measure);
    gaps.push(now - last);
    last = now;
    if (now - since < SHOWN_FOR) return;
    const { render } = scene.r.info;
    const fps = ((render.frame - frame) * 1000) / (now - since);
    const sorted = gaps.sort((a, b) => a - b);
    const screen = 1000 / (sorted[sorted.length >> 1] || 16.7);
    note.textContent = [
      `${fps.toFixed(0)} cuadros por segundo`,
      `Pausa más larga: ${(sorted.at(-1) ?? 0).toFixed(0)} ms`,
      `Se pegó ${freezes} veces, la peor ${longest.toFixed(0)} ms`,
      `Calidad: paso ${scene.level} de 3`,
      `Movimiento: ${scene.reduced ? "reducido, lo pide el teléfono" : "completo"}`,
      `Dibujo: ${canvas.width} × ${canvas.height}, ${(canvas.width / (canvas.clientWidth || 1)).toFixed(2)} por punto`,
      `Pantalla: ${devicePixelRatio.toFixed(2)} por punto, ${screen.toFixed(0)} Hz`,
      `${render.calls} piezas, ${(render.triangles / 1000).toFixed(0)} mil triángulos`,
      known.slice(0, 40),
    ].join("\n");
    gaps = [];
    since = now;
    frame = render.frame;
  };
  requestAnimationFrame(measure);
}
