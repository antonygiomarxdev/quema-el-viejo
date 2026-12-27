import puntos from "../../datos-de-prueba/mapa.json";
import { pintarMapa } from "../mapa/pintarMapa";

const donde = document.querySelector<HTMLElement>("#mapa");
if (donde) pintarMapa(donde, puntos);
