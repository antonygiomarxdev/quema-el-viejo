import { MAP_DATA } from "../../design/map-data.js";
import type { MapPoint } from "../contract";

type Label = { x: number; y: number; anchor: "start" | "middle" | "end" };

/** Dónde va el nombre de cada lugar, para que no se encimen. El número es el de docs/contract.md. */
const LABELS: Record<number, Label> = {
  1: { x: 18, y: 8, anchor: "start" },
  2: { x: -18, y: 22, anchor: "end" },
  3: { x: -30, y: -26, anchor: "start" },
  4: { x: 18, y: 8, anchor: "start" },
  5: { x: 16, y: -14, anchor: "start" },
  6: { x: 20, y: 14, anchor: "start" },
  7: { x: 18, y: 8, anchor: "start" },
  8: { x: -20, y: 14, anchor: "end" },
  9: { x: -16, y: 2, anchor: "end" },
  10: { x: -26, y: -20, anchor: "end" },
  11: { x: 16, y: -12, anchor: "start" },
  12: { x: 22, y: 6, anchor: "start" },
  13: { x: 14, y: -16, anchor: "start" },
  14: { x: 18, y: 14, anchor: "start" },
  15: { x: 18, y: 22, anchor: "start" },
  16: { x: 0, y: 38, anchor: "middle" },
  17: { x: 0, y: -26, anchor: "middle" },
};

const DEPARTMENTS = MAP_DATA.departments as unknown as Record<string, [number, number]>;

export const positionOf = (name: string) => DEPARTMENTS[name.replace("Costa ", "")];

const pin = ({ id, name, gunpowder }: MapPoint) => {
  const position = positionOf(name);
  const label = LABELS[id];
  if (!position || !label) return "";
  const [x, y] = position;
  const radius = Math.min(30, 7 + Math.sqrt(gunpowder) * 0.5);
  return `<g class="pin" data-place="${id}"><circle class="h" cx="${x}" cy="${y}" r="${(radius * 1.75).toFixed(1)}"/><circle class="b" cx="${x}" cy="${y}" r="${(radius * 0.52).toFixed(1)}"/><text x="${x + label.x}" y="${y + label.y}" text-anchor="${label.anchor}">${name.replace("Costa ", "")}</text></g>`;
};

/** El mapa de Nicaragua como texto SVG. Sirve igual al construir la página y en el teléfono. */
export function mapSvg(points: MapPoint[]) {
  const pins = [...points].sort((a, b) => (positionOf(a.name)?.[1] ?? 0) - (positionOf(b.name)?.[1] ?? 0)).map(pin);
  return `<svg viewBox="40 40 860 790" preserveAspectRatio="xMidYMid meet" style="overflow:visible" role="img" aria-label="Mapa de Nicaragua con la pólvora de cada departamento"><path class="map-land" d="${MAP_DATA.hon}"/><path class="map-land" d="${MAP_DATA.cri}"/><path d="${MAP_DATA.nic}" transform="translate(7 11)" fill="#0004"/><path class="map-nicaragua" d="${MAP_DATA.nic}"/><path class="map-lake" d="${MAP_DATA.cocibolca}"/><path class="map-lake" d="${MAP_DATA.xolotlan}"/><path d="${MAP_DATA.ometepe}" fill="var(--horizon)"/><g class="rings"></g>${pins.join("")}</svg>`;
}
