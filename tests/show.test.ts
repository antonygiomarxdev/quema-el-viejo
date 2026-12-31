// @vitest-environment happy-dom
import { describe, expect, it, vi } from "vitest";
import { POWDER } from "../design/doll/powder.js";
import { programOf } from "../design/doll/program.js";
import { random, seeded } from "../design/doll/random.js";
import { cuesOf, distinct } from "../design/doll/show.js";
import { DollScene } from "../design/doll.js";

const NAMES = Object.keys(POWDER);
const gifts = (n: number) => Array.from({ length: n }, (_, i) => ({ type: NAMES[(i * 5) % NAMES.length] ?? "" }));

/** A scene that takes anything and draws nothing. */
// biome-ignore lint/suspicious/noExplicitAny: it stands for every object of the scene
const nothing: any = new Proxy(() => {}, {
  get: (_, key) => (key === Symbol.toPrimitive ? () => 1 : nothing),
  set: () => true,
  apply: () => nothing,
});

HTMLCanvasElement.prototype.getContext = () => nothing;

describe("chance in the burn", () => {
  const three = () => [random(), random(), random()];

  it("is the same for everyone with the same viejo, and different for another one", () => {
    expect(seeded("3eQmwL21", three)).toEqual(seeded("3eQmwL21", three));
    expect(seeded("3eQmwL21", three)).not.toEqual(seeded("3eQmwL22", three));
  });

  it("doesn't change because of what happened in between", () => {
    const alone = seeded(1, three);
    const mixed = seeded(1, () => [random(), ...(seeded(2, three) && []), random(), random()]);
    expect(mixed).toEqual(alone);
  });
});

describe("the show", () => {
  it.each([0, 1, 9, 60, 500])("follows the program and gives everyone their turn, with %i gunpowders", (n) => {
    const list = gifts(n);
    const program = programOf(list, POWDER);
    const onGift = vi.fn();
    const cues = cuesOf(nothing, list, program, { onGift, seed: "a" });
    const times = cues.map(([at]) => at);
    expect(times).toEqual([...times].sort((a, b) => a - b));
    expect(times.at(-1)).toBeCloseTo(program.end);
    for (const [, run] of cues) run();
    expect(new Set(onGift.mock.calls.map(([, i]) => i)).size).toBe(n);
    expect(onGift).toHaveBeenCalledTimes(n);
  });

  it("weighs the same with 500 gunpowders as with 60", () => {
    const cost = (n: number) => cuesOf(nothing, gifts(n), programOf(gifts(n), POWDER), {}).length - n;
    expect(cost(500)).toBeLessThan(cost(60) * 1.3);
  });

  it("draws one of each kind first in a volley", () => {
    const list = ["crackle", "crackle", "rocket", "crackle", "strip"].map((type) => ({ type }));
    expect(distinct([0, 1, 2, 3, 4], list)).toEqual([0, 2, 4, 1, 3]);
  });
});

describe("a phone that falls behind", () => {
  function makeScene(clock?: () => number) {
    const scene = Object.create(DollScene.prototype);
    const seen: { at: number; quiet: boolean }[] = [];
    scene.fx = { t: 0, mute: false };
    scene.burning = { at: 0, clock, quiet: false, cues: [1, 5, 20, 21.5, 40].map((at) => [at, () => {}, at]) };
    scene.advance = (dt: number) => {
      const { burning } = scene;
      scene.follow(dt);
      seen.push({ at: burning.at, quiet: burning.quiet });
    };
    return { scene, seen };
  }

  it("catches up with the clock at once and without sound", () => {
    const { scene, seen } = makeScene(() => 22);
    scene.step(1 / 60);
    expect(scene.burning.at).toBeCloseTo(22);
    expect(scene.burning.cues).toHaveLength(1);
    expect(seen.slice(0, -1).every(({ quiet }) => quiet)).toBe(true);
    expect(scene.fx.mute).toBe(false);
    expect(scene.burning.quiet).toBe(false);
  });

  it("follows the clock and not the frames", () => {
    let second = 0;
    const { scene } = makeScene(() => second);
    for (const next of [0.02, 0.05, 0.2, 0.24]) {
      second = next;
      scene.step(1 / 60);
      expect(scene.burning.at).toBeCloseTo(next);
    }
  });
});
