import { expect, it } from "vitest";
import { spotsOf } from "../design/doll/count.js";
import { growthOf, tallAt } from "../design/doll/night.js";
import { POWDER } from "../design/doll/powder.js";
import { COUNT, programOf, SHOW } from "../design/doll/program.js";

const program = (n: number) =>
  programOf(
    Array.from({ length: n }, () => ({ type: "rocket" })),
    POWDER,
  );

it.each([0, 1, 2, 9, 300])("he grows with each turn and is never still for long, with %i gunpowders", (n) => {
  const { turns } = program(n);
  const growth = growthOf({ turns });
  const times = growth.map(([at = 0]) => at);
  const sizes = growth.map(([, tall = 0]) => tall);
  for (const { at } of turns) expect(times.some((time) => time > at && time < at + 1)).toBe(true);
  expect(times.at(-1)).toBe(COUNT);
  expect(sizes).toEqual([...sizes].sort((a, b) => a - b));
  expect(sizes.at(-1), "as big for whoever has little gunpowder").toBeCloseTo(4.2);
  const waits = [SHOW, ...times].slice(0, -1).map((time, i) => (times[i] ?? COUNT) - time);
  expect(Math.max(...waits)).toBeLessThan(16);
});

it("his size only depends on the second, for whoever arrives late", () => {
  const growth = growthOf(program(3));
  expect(tallAt(growth, SHOW)).toBe(1);
  expect(tallAt(growth, 0)).toBeCloseTo(4.2);
  const calm = Array.from({ length: 600 }, (_, i) => tallAt(growth, SHOW + i / 10, true));
  expect(calm, "with less motion he never bounces").toEqual([...calm].sort((a, b) => a - b));
});

it.each(["3", "10", "47", "2027"])("the lanterns write %s without two in the same spot", (text) => {
  const n = 21 * text.length;
  const spots = [...spotsOf(text, n)];
  expect(spots.every(Number.isFinite)).toBe(true);
  const points = Array.from({ length: n }, (_, i) => [spots[i * 2] ?? 0, spots[i * 2 + 1] ?? 0] as const);
  const closest = Math.min(
    ...points.flatMap(([x, y], i) => points.slice(i + 1).map(([u, v]) => Math.hypot(x - u, y - v))),
  );
  expect(closest).toBeGreaterThan(0.005);
  expect(Math.max(...spots.map(Math.abs))).toBeLessThan(Math.max(0.55, text.length * 0.45));
});

it("a digit that stays doesn't move when the next one changes", () => {
  const first = (text: string) => [...spotsOf(text, 54)].slice(0, 54);
  expect(first("57")).toEqual(first("58"));
});
