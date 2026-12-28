const COLORS = ["var(--ember)", "var(--brick)", "#c98084", "var(--text)", "#4f9285"];

/** Hace reventar el mapa que está dentro de un elemento. De muestra: la hora de cada lugar es la tarea 20 del repo. */
export function explodeMap(container: Element) {
  const rings = container.querySelector(".rings");
  if (!rings) return;
  const reducedMotion = matchMedia("(prefers-reduced-motion: reduce)").matches;
  let color = 0;
  for (const pin of container.querySelectorAll(".pin .b")) {
    const x = Number(pin.getAttribute("cx"));
    const y = Number(pin.getAttribute("cy"));
    const count = reducedMotion ? 1 : Math.min(9, 2 + Math.round(Number(pin.getAttribute("r")) / 2));
    for (let i = 0; i < count; i++) {
      setTimeout(
        () => {
          if (!rings.isConnected) return;
          const ring = document.createElementNS("http://www.w3.org/2000/svg", "circle");
          const angle = Math.random() * Math.PI * 2;
          const distance = i ? Math.random() * 34 : 0;
          ring.setAttribute("cx", String(x + Math.cos(angle) * distance));
          ring.setAttribute("cy", String(y + Math.sin(angle) * distance));
          ring.setAttribute("r", String(22 + Math.random() * 46));
          ring.setAttribute("class", "ring go");
          ring.style.stroke = COLORS[color++ % COLORS.length] ?? "";
          if (reducedMotion) ring.style.opacity = "0.6";
          rings.append(ring);
          setTimeout(() => ring.remove(), reducedMotion ? 4000 : 1500);
        },
        reducedMotion ? 0 : i * 330 + Math.random() * 500,
      );
    }
  }
}
