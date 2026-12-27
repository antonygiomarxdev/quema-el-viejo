import points from "../../fixtures/map.json";
import { drawMap } from "../map/drawMap";
import { explodeMap } from "../map/explodeMap";

const container = document.querySelector<HTMLElement>("#map");
if (container) {
  drawMap(container, points);
  document.querySelector("#explode")?.addEventListener("click", () => explodeMap(container));
}
