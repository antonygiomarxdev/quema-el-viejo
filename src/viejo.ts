import { type Contribution, LAYERS } from "./contract";

const files = import.meta.glob<string>("./pieces/*/*.svg", { eager: true, query: "?url", import: "default" });

export interface CatalogPiece {
  part: string;
  piece: string;
  url: string;
}

/** Todas las piezas que hay en src/pieces. Un archivo nuevo aparece solo. */
export const catalog: CatalogPiece[] = Object.entries(files).map(([path, url]) => {
  const [part = "", file = ""] = path.split("/").slice(-2);
  return { part, piece: file.replace(".svg", ""), url };
});

/** Apila las piezas de un viejo dentro de un elemento con la clase "viejo". */
export function drawViejo(container: HTMLElement, contributions: Pick<Contribution, "part" | "piece">[]) {
  container.replaceChildren();
  for (const layer of LAYERS) {
    for (const { piece } of contributions.filter((c) => c.part === layer)) {
      const drawing = catalog.find((c) => c.part === layer && c.piece === piece);
      if (!drawing) continue;
      const image = new Image(400, 600);
      image.src = drawing.url;
      image.alt = "";
      container.append(image);
    }
  }
}
