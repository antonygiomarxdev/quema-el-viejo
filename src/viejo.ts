import type { Contribution } from "./contract";

/** The doll the way the scene in design/doll.js understands it. */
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

/** What a viejo wears until someone adds something. */
export const BARE_DOLL: Doll = {
  face: "calm",
  hair: "none",
  hat: "none",
  hatColor: "bone",
  shirt: "jacket",
  shirtColor: "brick",
  pants: "solid",
  pantsColor: "navy",
  shoes: "sneakers",
  props: [],
  sign: "",
  gifts: [],
};

/** Turns the contributions of a viejo into its doll. */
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
