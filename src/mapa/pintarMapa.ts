import type { PuntoMapa } from "../contrato";

/** De relleno: una lista, de más a menos pólvora. El dibujo de Nicaragua es la tarea 5 del repo. */
export function pintarMapa(donde: HTMLElement, puntos: PuntoMapa[]) {
  const lista = document.createElement("ol");
  for (const { nombre, polvora } of [...puntos].sort((a, b) => b.polvora - a.polvora)) {
    const elemento = document.createElement("li");
    elemento.textContent = `${nombre}: ${polvora}`;
    lista.append(elemento);
  }
  donde.replaceChildren(lista);
}
