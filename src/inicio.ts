import ejemplo from "../datos-de-prueba/viejo-familia.json";
import type { Aporte } from "./contrato";
import { pintarViejo } from "./viejo";

const donde = document.querySelector<HTMLElement>("#viejo");
if (donde) pintarViejo(donde, ejemplo.aportes as Aporte[]);
