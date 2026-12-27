import { type Aporte, CAPAS } from "./contrato";

const archivos = import.meta.glob<string>("./piezas/*/*.svg", { eager: true, query: "?url", import: "default" });

export interface PiezaDibujada {
  parte: string;
  pieza: string;
  url: string;
}

/** Todas las piezas que hay en src/piezas. Un archivo nuevo aparece solo. */
export const catalogo: PiezaDibujada[] = Object.entries(archivos).map(([ruta, url]) => {
  const [parte = "", archivo = ""] = ruta.split("/").slice(-2);
  return { parte, pieza: archivo.replace(".svg", ""), url };
});

/** Apila las piezas de un viejo dentro de un elemento con la clase "viejo". */
export function pintarViejo(donde: HTMLElement, aportes: Pick<Aporte, "parte" | "pieza">[]) {
  donde.replaceChildren();
  for (const capa of CAPAS) {
    for (const aporte of aportes.filter((a) => a.parte === capa)) {
      const dibujo = catalogo.find((c) => c.parte === capa && c.pieza === aporte.pieza);
      if (!dibujo) continue;
      const imagen = new Image(400, 600);
      imagen.src = dibujo.url;
      imagen.alt = "";
      donde.append(imagen);
    }
  }
}
