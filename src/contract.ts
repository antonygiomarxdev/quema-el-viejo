// Lo que comparten todas las piezas. La explicación está en docs/contract.md.

export const PARTS = ["head", "hat", "shirt", "pants", "accessory", "gunpowder"] as const;
export type Part = (typeof PARTS)[number];

/** Las partes que se dibujan, de atrás hacia adelante. */
export const LAYERS = ["pants", "shirt", "head", "hat", "accessory"] as const satisfies readonly Part[];

/** Las partes que se pueden repetir en un mismo viejo. */
export const REPEATABLE_PARTS: readonly Part[] = ["accessory", "gunpowder"];

export interface Contribution {
  n: number;
  /** Hasta 20 letras. */
  author: string;
  part: Part;
  /** Nombre del archivo, sin .svg. */
  piece: string;
  /** Solo con pólvora, hasta 60 letras. Llega en null hasta que pasa `burnsAt`. */
  message?: string | null;
}

export interface Viejo {
  id: string;
  /** Hasta 24 letras. */
  name: string;
  /** Hasta 100 letras. */
  phrase: string | null;
  /** Instante en UTC, en milisegundos. */
  burnsAt: number;
  contributions: Contribution[];
}

export interface MapPoint {
  id: number;
  name: string;
  burnsAt: number;
  gunpowder: number;
}

/** Un viejo en el mapa: solo el muñeco, sin nombre, textos ni link. */
export interface MapFigure {
  pieces: Pick<Contribution, "part" | "piece">[];
}

/** La medianoche del 31 de diciembre de 2026 en Nicaragua. */
export const NICARAGUA_MIDNIGHT = Date.UTC(2027, 0, 1, 6);
