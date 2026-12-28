import { describe, expect, it } from "vitest";
import { programOf } from "../design/doll/program.js";
import { ashesOf, captionAt, stageAt } from "../src/burn/captions";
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
  const program = programOf(
    gifts.map(({ piece: type, message }) => ({ type, message })),
    POWDER,
  );
  return {
    program,
    at: (second: number) => captionAt(program, viejo, gifts, ({ piece }) => NAMES[piece] ?? "", second),
  };
}

describe("what is read at midnight", () => {
  const { program, at } = rehearse([put(1, "Kevin", "bigBang", "La clase de mate"), put(2, "Tía Nubia", "crackle")]);

  it("counts down, with a big number for each of the last ten seconds", () => {
    expect(at(-60.5)).toEqual({});
    expect(at(-59.5).tick).toBe("1:00");
    expect(at(-10.5).tick).toBe("0:11");
    expect([-10, -9.5, -0.1].map((second) => at(second).tick)).toEqual(["10", "10", "1"]);
    expect(at(0)).toEqual({ title: "¡Las doce!" });
  });

  it("says who put each gunpowder and what it takes away, from the smallest to the biggest", () => {
    const [first, second] = program.turns;
    expect(at(first?.at ?? 0).lines).toEqual([{ text: "Triquitraca", by: "de Tía Nubia", isMessage: false }]);
    expect(at(second?.at ?? 0).lines).toEqual([
      { text: "La clase de mate", by: "Mata suegra de Kevin", isMessage: true },
    ]);
  });

  it("keeps quiet right before the blast, and says goodbye after", () => {
    expect(stageAt(program, program.silence)).toBe("silence");
    for (const quiet of [program.swell, program.silence, program.boom]) expect(at(quiet)).toEqual({});
    expect(at(program.boom + 2)).toEqual({ title: "Adiós, Don Chepe", note: "Que se lleve los lunes" });
    expect(at(program.dawn)).toEqual({ title: "Feliz 2027" });
    expect(stageAt(program, program.end)).toBe("ashes");
  });

  it("until a message opens, the name of the gunpowder is there", () => {
    const { program: sealed, at: seen } = rehearse([put(1, "Kevin", "bigBang", null)]);
    expect(seen(sealed.turns[0]?.at ?? 0).lines).toEqual([{ text: "Mata suegra", by: "de Kevin", isMessage: false }]);
  });

  it("with a lot of gunpowder shows three names at a time, first whoever wrote something", () => {
    const crowd = Array.from({ length: 60 }, (_, i) =>
      put(i + 1, `P${i + 1}`, "crackle", i % 5 === 4 ? "Los lunes" : undefined),
    );
    const { at: seen, program: long } = rehearse(crowd);
    const caption = seen(long.turns[0]?.at ?? 0);
    expect(caption.lines).toHaveLength(3);
    expect(caption.lines?.[0]).toEqual({ text: "Los lunes", by: "P5", isMessage: true });
    expect(caption.note).toBe("y 2 más");
  });

  it("without gunpowder he goes anyway", () => {
    const { at: seen, program: short } = rehearse([]);
    expect(seen(1).note).toContain("Nadie le metió pólvora");
    expect(seen(short.boom + 2).title).toBe("Adiós, Don Chepe");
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
