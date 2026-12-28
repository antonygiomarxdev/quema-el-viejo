import { PIECES, POWDER } from "../../design/doll.js";
import type { Contribution, Part } from "../contract";

type Pieces = Record<string, { title: string; op: Record<string, [string, unknown]> }>;
const pieces = PIECES as unknown as Pieces;
const powders = POWDER as Record<string, { name: string }>;

/** What people call each part. */
export const partTitle = (part: Part) =>
  part === "gunpowder" ? "Pólvora" : part === "sign" ? "Cartel" : (pieces[part]?.title ?? part);

/** What can go on a part, with its display name. New pieces show up on their own. */
export const optionsOf = (part: Part): { piece: string; label: string }[] =>
  part === "gunpowder"
    ? Object.entries(powders).map(([piece, { name }]) => ({ piece, label: name }))
    : Object.entries(pieces[part]?.op ?? {})
        .filter(([piece]) => piece !== "none")
        .map(([piece, [label]]) => ({ piece, label }));

export const labelOf = ({ part, piece, text }: Pick<Contribution, "part" | "piece" | "text">) =>
  part === "sign" ? `Cartel: ${text}` : (optionsOf(part).find((option) => option.piece === piece)?.label ?? piece);
