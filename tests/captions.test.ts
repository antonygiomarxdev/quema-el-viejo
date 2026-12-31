import { describe, expect, it } from "vitest";
import { programOf } from "../design/doll/program.js";
import { ashesOf, captionAt, stageAt, yearOf } from "../src/burn/captions";
import { type Contribution, NICARAGUA_MIDNIGHT } from "../src/contract";

const POWDER = { crackle: { weight: 1, long: 1.3 }, bigBang: { weight: 9, long: 2 } };
const NAMES: Record<string, string> = { crackle: "Triquitraca", bigBang: "Mata suegra" };
const viejo = { name: "Don Chepe", phrase: "Que se lleve los lunes", burnsAt: NICARAGUA_MIDNIGHT };

const put = (n: number, author: string, piece: string, message?: string | null): Contribution => ({
  n,
  author,
  part: "gunpowder",
  piece,
  ...(message !== undefined && { message }),
});
function rehearse(gifts: Contribution[]) {
  const wishers = gifts.filter(({ message }) => message !== undefined);
  const program = programOf(
    gifts.map(({ piece: type }) => ({ type })),
    POWDER,
    wishers.length,
  );
  const nameOf = ({ piece }: Contribution) => NAMES[piece] ?? "";
  return { program, at: (second: number) => captionAt(program, viejo, { gifts, wishers }, nameOf, second) };
}

describe("what is read at midnight", () => {
  const { program, at } = rehearse([put(1, "Kevin", "bigBang", "La clase de mate"), put(2, "Tía Nubia", "crackle")]);

  it("counts down the last minute, and goes quiet for the last two seconds", () => {
    expect(at(-60.5)).toEqual({});
    expect([-60, -59.5, -30.2, -10, -9.5, -2.1].map((second) => at(second).tick)).toEqual([
      "60",
      "60",
      "31",
      "10",
      "10",
      "3",
    ]);
    expect(stageAt(program, -2)).toBe("silence");
    expect(at(-1)).toEqual({});
  });

  it("says who put each gunpowder, from the smallest to the biggest", () => {
    const [first, second] = program.turns;
    expect(at(first?.at ?? 0).lines).toEqual([{ text: "Triquitraca", by: "de Tía Nubia", isWish: false }]);
    expect(at(second?.at ?? 0).lines).toEqual([{ text: "Mata suegra", by: "de Kevin", isWish: false }]);
  });

  it("after the blast says goodbye, reads the wishes and greets the new year", () => {
    expect(stageAt(program, 0)).toBe("blast");
    expect(at(0), "nothing covers the blast").toEqual({});
    expect(at(4)).toEqual({ title: "Adiós, Don Chepe", note: "Que se lleve los lunes" });
    expect(at(program.wishes[0]?.at ?? 0).lines).toEqual([{ text: "La clase de mate", by: "Kevin", isWish: true }]);
    expect(at(program.year)).toEqual({ title: "Feliz 2027" });
    expect(stageAt(program, program.end)).toBe("ashes");
  });

  it("a rehearsal on the days before greets the same year", () => {
    const days = [27, 31].map((day) => Date.UTC(2026, 11, day, 17));
    expect(days.map((burnsAt) => yearOf({ burnsAt }))).toEqual([2027, 2027]);
  });

  it("a wish that hasn't opened yet leaves its place empty", () => {
    const { program: sealed, at: seen } = rehearse([put(1, "Kevin", "bigBang", null)]);
    expect(seen(sealed.wishes[0]?.at ?? 0).lines).toEqual([]);
  });

  it("with a lot of gunpowder shows three names at a time and how many more there are", () => {
    const crowd = Array.from({ length: 60 }, (_, i) => put(i + 1, `P${i + 1}`, "crackle"));
    const { at: seen, program: long } = rehearse(crowd);
    const caption = seen(long.turns[0]?.at ?? 0);
    expect(caption.lines?.map(({ by }) => by)).toEqual(["P1", "P2", "P3"]);
    expect(caption.note).toBe("y 2 más");
  });

  it("without gunpowder he goes anyway", () => {
    const { at: seen } = rehearse([]);
    expect(seen(-40).note).toContain("Nadie le metió pólvora");
    expect(seen(4).title).toBe("Adiós, Don Chepe");
  });
});

it("the ashes keep every message, and name everyone once", () => {
  const contributions = [put(1, "Kevin", "crackle", "Los lunes"), put(2, "Kevin", "crackle"), put(3, "Ana", "crackle")];
  expect(ashesOf(contributions)).toEqual({
    messages: [{ message: "Los lunes", author: "Kevin" }],
    isSealed: false,
    authors: ["Kevin", "Ana"],
  });
  expect(ashesOf([put(1, "Kevin", "crackle", null)]).isSealed).toBe(true);
});
