import { expect, it } from "vitest";
import { NICARAGUA_MIDNIGHT } from "../src/contract";
import { timeLeft } from "../src/landing/countdown";

const MINUTE = 60_000;

it("reaches zero right at midnight", () => {
  const left = (ms: number) => timeLeft(NICARAGUA_MIDNIGHT, NICARAGUA_MIDNIGHT - ms);
  expect(left(((3 * 24 + 4) * 60 + 5) * MINUTE + 6000)).toEqual([3, 4, 5, 6]);
  expect(left(MINUTE)).toEqual([0, 0, 1, 0]);
  expect(left(1)).toEqual([0, 0, 0, 1]);
  expect(left(0)).toEqual([0, 0, 0, 0]);
  expect(left(-MINUTE)).toEqual([0, 0, 0, 0]);
});
