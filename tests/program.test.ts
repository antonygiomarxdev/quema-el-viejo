import { describe, expect, it } from "vitest";
import {
  COUNT,
  FUSE,
  POWDER_FROM,
  POWDER_TO,
  programOf,
  SHOW,
  SILENCE,
  turnAt,
  WISHES,
} from "../design/doll/program.js";
import { BURN_MS } from "../src/clock";
import { MAX_CONTRIBUTIONS } from "../src/contract";

const POWDER = {
  crackle: { weight: 1, long: 1.3 },
  rocket: { weight: 6, long: 1.4 },
  strip: { weight: 7, long: 3 },
  bigBang: { weight: 9, long: 2 },
};
const NAMES = Object.keys(POWDER);
const gifts = (n: number) => Array.from({ length: n }, (_, i) => ({ type: NAMES[i % 4] ?? "" }));
const positions = (n: number) => Array.from({ length: n }, (_, i) => i);

describe("the program of the night", () => {
  it("bursts at midnight however much gunpowder there is, and everybody gets a turn", () => {
    expect([FUSE, SHOW, POWDER_FROM, POWDER_TO, COUNT, SILENCE, 0, WISHES]).toEqual(
      [FUSE, SHOW, POWDER_FROM, POWDER_TO, COUNT, SILENCE, 0, WISHES].sort((a, b) => a - b),
    );
    for (const n of [1, 5, 14, 30, MAX_CONTRIBUTIONS]) {
      const { turns } = programOf(gifts(n), POWDER);
      const last = turns.at(-1);
      expect(turns[0]?.at, `${n} gunpowders`).toBeGreaterThanOrEqual(POWDER_FROM);
      expect((last?.at ?? 0) + (last?.long ?? 0)).toBeCloseTo(POWDER_TO);
      expect(turns.flatMap((turn) => turn.gifts).sort((a, b) => a - b)).toEqual(positions(n));
    }
    expect(programOf([], POWDER).turns).toEqual([]);
  });

  it("goes from the smallest to the biggest, one after the other", () => {
    const list = gifts(9);
    const { turns } = programOf(list, POWDER);
    const weights = turns.map(({ gifts: [i = 0] }) => POWDER[list[i]?.type as keyof typeof POWDER].weight);
    expect(weights).toEqual([...weights].sort((a, b) => a - b));
    turns.forEach(({ at, long }, i) => {
      expect(at + long).toBeCloseTo(turns[i + 1]?.at ?? POWDER_TO);
    });
  });

  it("gives every wish its time, and the ashes come while the server still says he is burning", () => {
    for (const n of [0, 1, 7, 8, 40, MAX_CONTRIBUTIONS]) {
      const { wishes, year, dawn, end } = programOf([], POWDER, n);
      expect(wishes.flatMap((turn) => turn.wishes)).toEqual(positions(n));
      wishes.forEach(({ at, long }, i) => {
        expect(long, "time to read it").toBeGreaterThan(3);
        expect(at + long).toBeCloseTo(wishes[i + 1]?.at ?? year);
      });
      expect(year).toBeGreaterThanOrEqual(WISHES);
      expect(dawn).toBeGreaterThan(year);
      expect(end * 1000, `${n} wishes`).toBeLessThan(BURN_MS);
    }
  });

  it("says whose turn it is", () => {
    const { turns } = programOf(gifts(3), POWDER);
    const start = turns[0]?.at ?? 0;
    expect(turnAt(turns, start - 0.1)).toBeUndefined();
    expect(turnAt(turns, start)?.gifts).toEqual([0]);
    expect(turnAt(turns, POWDER_TO + 0.1)).toBeUndefined();
  });

  it("gives a gunpowder it doesn't know a turn too", () => {
    expect(programOf([{ type: "unknown" }], POWDER).turns).toHaveLength(1);
  });
});
