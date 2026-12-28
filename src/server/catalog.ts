import type { Part } from "../contract";

/** Built by astro.config.ts from the pieces in design/doll.js, so the server never loads the 3D. */
declare const __CATALOG__: { pieces: Record<Part, string[]>; colors: string[] };

export const hasPiece = (part: Part, piece: unknown): piece is string =>
  typeof piece === "string" && piece !== "none" && __CATALOG__.pieces[part].includes(piece);

export const hasColor = (color: unknown): color is string =>
  typeof color === "string" && __CATALOG__.colors.includes(color);
