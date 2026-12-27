import type { MapPoint } from "../contract";
import { mapSvg } from "./mapSvg";

/** Pinta el mapa en un elemento. Para que revienten los lugares está `explodeMap`. */
export function drawMap(container: HTMLElement, points: MapPoint[]) {
  container.classList.add("map");
  container.innerHTML = mapSvg(points);
}
