import { pintarQuema } from "../quema/pintarQuema";

const buscar = <T extends Element>(id: string) => document.querySelector(id) as T;
const ctx = buscar<HTMLCanvasElement>("#lienzo").getContext("2d");
const avance = buscar<HTMLInputElement>("#avance");
const polvora = buscar<HTMLInputElement>("#polvora");
const suave = buscar<HTMLInputElement>("#suave");

function pintar() {
  if (!ctx) return;
  pintarQuema(ctx, {
    avance: avance.valueAsNumber,
    polvora: polvora.valueAsNumber,
    semilla: 1,
    suave: suave.checked,
  });
}

for (const control of [avance, polvora, suave]) control.addEventListener("input", pintar);
pintar();
