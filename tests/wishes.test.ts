// @vitest-environment happy-dom
import { expect, it, vi } from "vitest";
import { MOST_WISHES, Wishes, wishSpot } from "../design/doll.js";

/** The scene without its drawing: only what the wishes use. */
const makeScene = (reduced = false) => ({
  reduced,
  extras: [] as Wishes[],
  world: { add: vi.fn(), localToWorld: vi.fn() },
  cam: { fov: 22 },
  glow: { material: { map: null } },
  fx: { burst: vi.fn(), spark: vi.fn() },
  prepare: vi.fn(),
  stir: vi.fn(),
});
const run = (wishes: Wishes, seconds: number) => {
  for (let t = 0; t < seconds; t += 1 / 30) wishes.step(1 / 30);
};
const names = (wishes: Wishes) => wishes.list.map(({ name }: { name: number }) => name);

it("the ones he already had are in place, and each new one falls and sparkles once", () => {
  const scene = makeScene();
  const wishes = new Wishes(scene);
  wishes.show([1, 2]);
  run(wishes, 1);
  expect(wishes.papers.count).toBe(2);
  expect(scene.fx.burst).not.toHaveBeenCalled();
  wishes.show([1, 2, 5, 6]);
  run(wishes, 6);
  expect(wishes.papers.count).toBe(4);
  expect(scene.fx.burst).toHaveBeenCalledTimes(2);
  wishes.show([1, 2, 5, 6]);
  run(wishes, 6);
  expect(scene.fx.burst, "nothing new, nothing falls").toHaveBeenCalledTimes(2);
});

it("the rest stay put when one is removed, and the next one takes its place", () => {
  const wishes = new Wishes(makeScene());
  wishes.show([1, 2, 3]);
  const homeOf = (name: number) => wishes.list.find((one: { name: number }) => one.name === name)?.home;
  const [second, third] = [homeOf(2), homeOf(3)];
  wishes.show([1, 3]);
  expect(homeOf(3)).toBe(third);
  wishes.show([1, 3, 4]);
  expect(homeOf(4)).toEqual(second);
});

it("with too many to fit, the newest are the ones in sight", () => {
  const wishes = new Wishes(makeScene());
  wishes.show(Array.from({ length: MOST_WISHES + 3 }, (_, i) => i));
  wishes.show(Array.from({ length: MOST_WISHES + 4 }, (_, i) => i));
  run(wishes, 4);
  expect(wishes.papers.count).toBe(MOST_WISHES);
  expect(names(wishes)).toContain(MOST_WISHES + 3);
  expect(names(wishes)).not.toContain(3);
});

it("none hides his face or his sign", () => {
  for (let i = 0; i < MOST_WISHES; i++) {
    const { x, y } = wishSpot(i);
    expect(Math.abs(x) > 1.2 || y > 3.6, `spot ${i}: ${x.toFixed(2)}, ${y.toFixed(2)}`).toBe(true);
  }
});

it("with reduced motion they appear in place and stay still", () => {
  const scene = makeScene(true);
  const wishes = new Wishes(scene);
  wishes.show([]);
  wishes.show([1]);
  wishes.step(0.1);
  const before = [...wishes.papers.instanceMatrix.array.slice(0, 16)];
  wishes.step(1);
  expect([...wishes.papers.instanceMatrix.array.slice(0, 16)]).toEqual(before);
  expect(scene.fx.spark).not.toHaveBeenCalled();
});
