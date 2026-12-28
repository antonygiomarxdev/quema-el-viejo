import { FUSE, turnAt } from "../../design/doll/program.js";
import type { Contribution, Viejo } from "../contract";

/** The times of a burn, in seconds since midnight. They come from `programOf`, in design/doll/program.js. */
export interface Program {
  turns: { at: number; long: number; gifts: number[] }[];
  swell: number;
  silence: number;
  boom: number;
  dawn: number;
  end: number;
}

export type Stage =
  "waiting" | "fuse" | "count" | "opening" | "powder" | "swell" | "silence" | "blast" | "dawn" | "ashes";

/** The last seconds get a big number each. */
export const COUNT = 10;
/** The goodbye waits until he is in pieces. */
const GOODBYE = 1;
/** In a volley, more names than this can't be read in time. */
const NAMES = 3;

export function stageAt(program: Program, second: number): Stage {
  if (second < -FUSE) return "waiting";
  if (second < -COUNT) return "fuse";
  if (second < 0) return "count";
  if (second < (program.turns[0]?.at ?? program.swell)) return "opening";
  if (second < program.swell) return "powder";
  if (second < program.silence) return "swell";
  if (second < program.boom) return "silence";
  if (second < program.dawn) return "blast";
  return second < program.end ? "dawn" : "ashes";
}

/** What is read at one moment. `tick` is only for the eyes: out loud every second, it would cover everything else. */
export interface Caption {
  tick?: string;
  title?: string;
  /** What somebody wrote or put, and who. */
  lines?: { text: string; by: string; isMessage: boolean }[];
  note?: string;
}

/** The year that starts with this burn. */
export const yearOf = ({ burnsAt }: Pick<Viejo, "burnsAt">) => new Date(burnsAt).getUTCFullYear();

export function captionAt(
  program: Program,
  viejo: Pick<Viejo, "name" | "phrase" | "burnsAt">,
  /** The gunpowder, in the order the program was made with. */
  gifts: Contribution[],
  nameOf: (gift: Contribution) => string,
  second: number,
): Caption {
  const left = Math.ceil(-second);
  switch (stageAt(program, second)) {
    case "fuse":
      return {
        tick: `${Math.floor(left / 60)}:${String(left % 60).padStart(2, "0")}`,
        note: "Ya se encendió la mecha. Nadie le puede poner nada más.",
      };
    case "count":
      return { tick: String(left) };
    case "opening":
      return { title: "¡Las doce!", ...(!gifts.length && { note: "Nadie le metió pólvora, pero igual se va." }) };
    case "powder": {
      const turn: number[] = turnAt(program, second)?.gifts ?? [];
      const put = turn.flatMap((i) => gifts[i] ?? []);
      const alone = put.length === 1;
      // Whoever wrote something goes first
      const shown = [...put.filter((gift) => gift.message), ...put.filter((gift) => !gift.message)].slice(0, NAMES);
      return {
        lines: shown.map((gift) => ({
          text: gift.message || nameOf(gift),
          by: !alone ? gift.author : gift.message ? `${nameOf(gift)} de ${gift.author}` : `de ${gift.author}`,
          isMessage: Boolean(gift.message),
        })),
        ...(put.length > NAMES && { note: `y ${put.length - NAMES} más` }),
      };
    }
    case "blast":
      if (second < program.boom + GOODBYE) return {};
      return { title: `Adiós, ${viejo.name}`, ...(viejo.phrase && { note: viejo.phrase }) };
    case "dawn":
      return { title: `Feliz ${yearOf(viejo)}` };
    default:
      return {};
  }
}

/** What the ashes say: every message, and everyone who built him, once each. */
export const ashesOf = (contributions: Contribution[]) => ({
  messages: contributions.flatMap(({ message, author }) => (message ? [{ message, author }] : [])),
  isSealed: contributions.some(({ message }) => message === null),
  authors: [...new Set(contributions.map(({ author }) => author))],
});
