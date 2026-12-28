import type { MapPoint } from "../contract";
import { mapSvg } from "./mapSvg";

/** Paints the map in an element. To make the places go off, use `explodeMap`. */
export function drawMap(container: HTMLElement, points: MapPoint[]) {
  container.classList.add("map");
  container.innerHTML = mapSvg(points);
}
