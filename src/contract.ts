// Lo que comparten todas las piezas. La explicación está en docs/contract.md.

export const PARTS = ["face", "hair", "hat", "shirt", "pants", "shoes", "props", "sign", "gunpowder"] as const;
export type Part = (typeof PARTS)[number];

/** Las partes con piezas en `PIECES`, de design/doll.js. */
export const WEARABLE_PARTS = ["face", "hair", "hat", "shirt", "pants", "shoes", "props"] as const;

/** Las partes donde quien aporta elige el color de la tela. */
export const COLORED_PARTS: readonly Part[] = ["hat", "shirt", "pants"];

/** Las partes que se pueden repetir en un mismo viejo. */
export const REPEATABLE_PARTS: readonly Part[] = ["props", "gunpowder"];

export interface Contribution {
  n: number;
  /** Hasta 20 letras. */
  author: string;
  part: Part;
  /** Nombre de la pieza en design/doll.js: de `PIECES`, o de `POWDER` si es pólvora. En el cartel es "sign". */
  piece: string;
  /** Solo en sombrero, camisa y pantalón: un nombre de `CLOTH_COLORS`. */
  color?: string;
  /** Solo en el cartel: lo que dice, hasta 34 letras. */
  text?: string;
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

/** Un viejo en el mapa: solo el muñeco, sin nombre, cartel, textos ni link. */
export interface MapFigure {
  pieces: Pick<Contribution, "part" | "piece" | "color">[];
}

/** La medianoche del 31 de diciembre de 2026 en Nicaragua. */
export const NICARAGUA_MIDNIGHT = Date.UTC(2027, 0, 1, 6);
