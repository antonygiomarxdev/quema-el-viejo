// @vitest-environment happy-dom
import { expect, it } from "vitest";
import { NICARAGUA_MIDNIGHT } from "../src/contract";
import { smokeAt } from "../src/viejo-page/wishes";

const HOUR = 3_600_000;

it("the volcano smokes a bit more each night until the 31st, and calms down after midnight", () => {
  const nights = [27, 28, 29, 30, 31].map((day) => Date.UTC(2026, 11, day + 1, 2)); // 8 p.m. in Nicaragua
  expect(nights.map(smokeAt)).toEqual([0, 0.25, 0.5, 0.75, 1]);
  expect(smokeAt(NICARAGUA_MIDNIGHT - 1)).toBe(1);
  expect(smokeAt(NICARAGUA_MIDNIGHT + HOUR)).toBe(0);
});
