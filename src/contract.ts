// Lo que comparten todas las piezas. La explicación está en docs/contract.md.

export const PARTS = ["face", "hair", "hat", "shirt", "pants", "shoes", "props", "sign", "gunpowder"] as const;
export type Part = (typeof PARTS)[number];

/** Las partes con piezas en `PIECES`, de design/doll.js. */
export const WEARABLE_PARTS = ["face", "hair", "hat", "shirt", "pants", "shoes", "props"] as const;

/** Las partes donde quien aporta elige el color de la tela. */
export const COLORED_PARTS: readonly Part[] = ["hat", "shirt", "pants"];

/** Las partes que se pueden repetir en un mismo viejo. */
export const REPEATABLE_PARTS: readonly Part[] = ["props", "gunpowder"];

/** How many characters fit in each text, counted the way `maxlength` does. */
export const LIMITS = { name: 24, phrase: 100, author: 20, sign: 34, message: 60 } as const;

/** A high cap, only so nobody can take a viejo down with contributions. */
export const MAX_CONTRIBUTIONS = 500;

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
  /** Gunpowder only, up to 60 characters. It is null until `burnsAt`, and missing when there is no message. */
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

/** What the creator of a viejo receives. It is the only time the server sends the keys. */
export interface CreatedViejo {
  id: string;
  viewUrl: string;
  /** The view link, with the key after `#build=`. */
  buildUrl: string;
  /** The owner's key: it removes pieces, replaces the build link or deletes the viejo. */
  ownerCode: string;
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
