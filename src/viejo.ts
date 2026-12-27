import type { Contribution } from "./contract";

/** El muñeco como lo entiende la escena de design/doll.js. */
export interface Doll {
  face: string;
  hair: string;
  hat: string;
  hatColor: string;
  shirt: string;
  shirtColor: string;
  pants: string;
  pantsColor: string;
  shoes: string;
  props: string[];
  sign: string;
  gifts: { type: string }[];
}

/** Lo que lleva un viejo mientras nadie le pone nada. */
export const BARE_DOLL: Doll = {
  face: "happy",
  hair: "none",
  hat: "none",
  hatColor: "powder",
  shirt: "cotona",
  shirtColor: "white",
  pants: "solid",
  pantsColor: "indigo",
  shoes: "flipFlops",
  props: [],
  sign: "",
  gifts: [],
};

/** Convierte los aportes de un viejo en su muñeco. */
export function toDoll(contributions: Pick<Contribution, "part" | "piece" | "color" | "text">[]): Doll {
  const doll: Doll = { ...BARE_DOLL, props: [], gifts: [] };
  for (const { part, piece, color, text } of contributions) {
    if (part === "gunpowder") doll.gifts.push({ type: piece });
    else if (part === "props") doll.props.push(piece);
    else if (part === "sign") doll.sign = text ?? "";
    else doll[part] = piece;
    if (color && (part === "hat" || part === "shirt" || part === "pants")) doll[`${part}Color`] = color;
  }
  return doll;
}
