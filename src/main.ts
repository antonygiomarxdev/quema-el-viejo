import example from "../fixtures/family-viejo.json";
import type { Contribution } from "./contract";
import { drawViejo } from "./viejo";

const container = document.querySelector<HTMLElement>("#viejo");
if (container) drawViejo(container, example.contributions as Contribution[]);
