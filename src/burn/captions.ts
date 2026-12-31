import { COUNT, FUSE, SHOW, SILENCE, turnAt, WISHES } from "../../design/doll/program.js";
import type { Contribution, Viejo } from "../contract";

/** The times of a night, in seconds since midnight. They come from `programOf`, in design/doll/program.js. */
export interface Program {
  turns: { at: number; long: number; gifts: number[] }[];
  wishes: { at: number; long: number; wishes: number[] }[];
  year: number;
  dawn: number;
  end: number;
}

export type Stage = "waiting" | "fuse" | "show" | "count" | "silence" | "blast" | "wishes" | "year" | "dawn" | "ashes";

/** The goodbye waits until he is in pieces. */
const GOODBYE = 3;
/** More names or wishes than this can't be read in time. */
const MOST = 3;

export function stageAt(program: Program, second: number): Stage {
  if (second < FUSE) return "waiting";
  if (second < SHOW) return "fuse";
  if (second < COUNT) return "show";
  if (second < SILENCE) return "count";
  if (second < 0) return "silence";
  if (second < WISHES) return "blast";
  if (second < program.year) return "wishes";
  if (second < program.dawn) return "year";
  return second < program.end ? "dawn" : "ashes";
}

/** Whether the night has taken over the page. Before, it is the page of every day. */
export const isShow = (stage: Stage) => stage !== "waiting" && stage !== "fuse";

/** What is read at one moment. `tick` is only for the eyes: out loud every second, it would cover everything else. */
export interface Caption {
  tick?: string;
  title?: string;
  /** What somebody wrote or put, and who. */
  lines?: { text: string; by: string; isWish: boolean }[];
  note?: string;
}

const HALF_A_YEAR = 182 * 86_400_000;
/** The year that starts with this burn. A rehearsal some days before greets that same one. */
export const yearOf = ({ burnsAt }: Pick<Viejo, "burnsAt">) => new Date(burnsAt + HALF_A_YEAR).getUTCFullYear();

/** The first few, and how many are left out. */
const few = <Item>(all: Item[], line: (item: Item) => { text: string; by: string; isWish: boolean }) => ({
  lines: all.slice(0, MOST).map(line),
  ...(all.length > MOST && { note: `y ${all.length - MOST} más` }),
});

export function captionAt(
  program: Program,
  viejo: Pick<Viejo, "name" | "phrase" | "burnsAt">,
  /** Who put gunpowder and who left a wish, in the order the program was made with. */
  { gifts, wishers }: { gifts: Contribution[]; wishers: Contribution[] },
  nameOf: (gift: Contribution) => string,
  second: number,
): Caption {
  const tick = String(Math.ceil(-second));
  switch (stageAt(program, second)) {
    case "show": {
      const turn: number[] = turnAt(program.turns, second)?.gifts ?? [];
      const put = turn.flatMap((i) => gifts[i] ?? []);
      if (!gifts.length) return { tick, note: "Nadie le metió pólvora, pero igual se va." };
      const [only] = put;
      if (!only) return { tick };
      return {
        tick,
        ...few(put, (gift) => ({
          text: nameOf(gift),
          by: put.length > 1 ? gift.author : `de ${gift.author}`,
          isWish: false,
        })),
      };
    }
    case "count":
      return { tick };
    case "blast":
      if (second < GOODBYE) return {};
      return { title: `Adiós, ${viejo.name}`, ...(viejo.phrase && { note: viejo.phrase }) };
    case "wishes": {
      const turn: number[] = turnAt(program.wishes, second)?.wishes ?? [];
      const open = turn.flatMap((i) => wishers[i] ?? []).filter(({ message }) => message);
      return few(open, ({ message, author }) => ({ text: message ?? "", by: author, isWish: true }));
    }
    case "year":
    case "dawn":
      return { title: `Feliz ${yearOf(viejo)}` };
    default:
      return {};
  }
}

/** What the ashes say: every wish, and everyone who built him, once each. */
export const ashesOf = (contributions: Contribution[]) => ({
  messages: contributions.flatMap(({ message, author }) => (message ? [{ message, author }] : [])),
  isSealed: contributions.some(({ message }) => message === null),
  authors: [...new Set(contributions.map(({ author }) => author))],
});
