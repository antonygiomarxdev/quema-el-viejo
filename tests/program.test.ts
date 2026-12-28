import { describe, expect, it } from "vitest";
import { OPENING, programOf, turnAt } from "../design/doll/program.js";
import { BURN_MS } from "../src/clock";
import { MAX_CONTRIBUTIONS } from "../src/contract";

const POWDER = {
  crackle: { weight: 1, long: 1.3 },
  rocket: { weight: 6, long: 1.4 },
  strip: { weight: 7, long: 3 },
  bigBang: { weight: 9, long: 2 },
};
const NAMES = Object.keys(POWDER);
/** `n` gunpowders of every kind, half of them with a sealed message. */
const gifts = (n: number) =>
  Array.from({ length: n }, (_, i) => ({ type: NAMES[i % 4] ?? "", ...(i % 2 && { message: null }) }));

describe("the program of the burn", () => {
  it("fits in 90 seconds however much gunpowder there is, and everybody gets a turn", () => {
    for (const n of [0, 1, 5, 14, 30, MAX_CONTRIBUTIONS]) {
      const { turns, boom, dawn, end } = programOf(gifts(n), POWDER);
      expect(end * 1000, `${n} gunpowders`).toBeLessThan(BURN_MS);
      expect(boom).toBeLessThan(dawn);
      expect(turns.flatMap((turn) => turn.gifts).sort((a, b) => a - b)).toEqual(gifts(n).map((_, i) => i));
    }
  });

  it("goes from the smallest to the biggest, one after the other", () => {
    const list = gifts(9);
    const { turns, swell } = programOf(list, POWDER);
    const weights = turns.map(({ gifts: [i = 0] }) => POWDER[list[i]?.type as keyof typeof POWDER].weight);
    expect(weights).toEqual([...weights].sort((a, b) => a - b));
    turns.forEach(({ at, long }, i) => {
      expect(at + long).toBeCloseTo(turns[i + 1]?.at ?? swell);
    });
  });

  it("doesn't move when the messages open", () => {
    const sealed = gifts(12);
    const open = sealed.map((gift) => ("message" in gift ? { ...gift, message: "Las deudas" } : gift));
    expect(programOf(open, POWDER)).toEqual(programOf(sealed, POWDER));
  });

  it("is short with little gunpowder, and he bursts without any too", () => {
    expect(programOf([], POWDER).boom).toBeLessThan(10);
    expect(programOf(gifts(2), POWDER).end).toBeLessThan(35);
  });

  it("says whose turn it is", () => {
    const program = programOf(gifts(3), POWDER);
    expect(turnAt(program, OPENING - 0.1)).toBeUndefined();
    expect(turnAt(program, OPENING)?.gifts).toEqual([0]);
    expect(turnAt(program, program.swell)).toBeUndefined();
  });

  it("gives a gunpowder it doesn't know a turn too", () => {
    expect(programOf([{ type: "unknown" }], POWDER).turns).toHaveLength(1);
  });
});
