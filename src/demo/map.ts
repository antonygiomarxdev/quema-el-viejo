import points from "../../fixtures/map.json";
import { drawMap } from "../map/drawMap";

const container = document.querySelector<HTMLElement>("#map");
if (container) drawMap(container, points);
