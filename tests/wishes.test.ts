// @vitest-environment happy-dom
import { PerspectiveCamera, Vector3 } from "three";
import { expect, it, vi } from "vitest";
import { MOST_WISHES, Wishes } from "../design/doll.js";

/** The scene without its drawing: only what the wishes use. */
const makeScene = (reduced = false) => {
  const cam = new PerspectiveCamera(22, 0.85, 1, 60);
  cam.position.set(0, 4, 14);
  cam.lookAt(0, 1.5, 0);
  cam.updateMatrixWorld();
  return {
    reduced,
    cam,
    size: [400, 460, 2],
    extras: [] as Wishes[],
    s: { add: vi.fn() },
    fx: { burst: vi.fn(), spark: vi.fn() },
    prepare: vi.fn(),
    stir: vi.fn(),
  };
};
const run = (wishes: Wishes, seconds: number) => {
  for (let t = 0; t < seconds; t += 1 / 30) wishes.step(1 / 30);
};
const upTo = (n: number) => Array.from({ length: n }, (_, i) => i + 1);
const names = (wishes: Wishes) => wishes.list.map(({ name }: { name: number }) => name);
const shown = (wishes: Wishes) => wishes.halos.geometry.drawRange.count;
const find = (wishes: Wishes, name: number | null) =>
  wishes.list.find((one: { name: number | null }) => one.name === name);

it("the ones he already had are up there, and each new one rises to its place", () => {
  const wishes = new Wishes(makeScene());
  wishes.show([1, 2]);
  run(wishes, 0.1);
  expect(shown(wishes)).toBe(2);
  wishes.show([1, 2, 5]);
  run(wishes, 0.1);
  const start = find(wishes, 5).pos.y;
  run(wishes, 8);
  expect(find(wishes, 5).pos.y).toBeGreaterThan(start);
  expect(shown(wishes)).toBe(3);
});

it("a wish always looks the same, whoever opens the page", () => {
  const look = (names: number[]) => {
    const wishes = new Wishes(makeScene());
    wishes.show(names);
    const { shape, cut, hue, size } = find(wishes, 7);
    return { shape, cut, hue, size };
  };
  expect(look([7])).toEqual(look([1, 2, 3, 7, 9]));
});

it("the one being written becomes the one the server saved", () => {
  const scene = makeScene();
  const wishes = new Wishes(scene);
  wishes.show([1]);
  wishes.write("Salud para todos", "La abuela", [0.5, 0.8]);
  run(wishes, 0.3);
  wishes.show([1, 2]);
  expect(names(wishes)).toEqual([1, 2]);
  run(wishes, 7);
  expect(scene.fx.burst, "it lights up once").toHaveBeenCalledTimes(1);
});

it("with too many, the newest are the ones in sight", () => {
  const wishes = new Wishes(makeScene());
  wishes.show(upTo(MOST_WISHES + 4));
  run(wishes, 0.1);
  expect(shown(wishes)).toBe(MOST_WISHES);
  expect(names(wishes)).toContain(MOST_WISHES + 4);
  expect(names(wishes)).not.toContain(4);
});

it("none hides his face or his sign", () => {
  const wishes = new Wishes(makeScene());
  wishes.show(upTo(120));
  run(wishes, 0.1);
  for (const { name, pos } of wishes.list)
    expect(pos.z < -1 || Math.abs(pos.x) > 1.2 || pos.y > 4.6, `${name}: ${pos.toArray()}`).toBe(true);
});

it("the sky gets warmer with each wish", () => {
  const warmth = (n: number) => {
    const wishes = new Wishes(makeScene());
    wishes.show(upTo(n));
    return wishes.warmth;
  };
  expect(warmth(0)).toBe(0);
  expect(warmth(1)).toBeGreaterThan(0);
  expect(warmth(60)).toBeGreaterThan(warmth(10));
});

it("with reduced motion they appear in place and stay still", () => {
  const scene = makeScene(true);
  const wishes = new Wishes(scene);
  wishes.show([]);
  wishes.show([1]);
  wishes.step(0.1);
  const before = [...wishes.a.spot.array.slice(0, 4)];
  wishes.step(1);
  expect([...wishes.a.spot.array.slice(0, 4)]).toEqual(before);
  expect(scene.fx.spark).not.toHaveBeenCalled();
});

it("none ends up behind the name or the phrase", () => {
  const wishes = new Wishes(makeScene());
  Object.assign(wishes, { top: 0.12, wide: 0.62 });
  wishes.show(upTo(200));
  run(wishes, 0.1);
  for (const { name, pos } of wishes.list) {
    const { x, y } = pos.clone().project(wishes.scene.cam);
    const [across, down] = [(x + 1) / 2, (1 - y) / 2];
    expect(down > 0.12 || Math.abs(across - 0.5) > 0.31, `${name}: ${across.toFixed(2)}, ${down.toFixed(2)}`).toBe(
      true,
    );
  }
});

it.each([1, 2, 3, 6, 20, 60, 200])("the mouth of the volcano is in sight with %i wishes", (count) => {
  const wishes = new Wishes(makeScene());
  Object.assign(wishes, { top: 0.12, wide: 0.62 });
  // Whoever is the newest, on whichever side
  for (const first of [0, 1]) {
    wishes.show(Array.from({ length: count }, (_, i) => first * 500 + i + 1));
    run(wishes, first ? 40 : 0.1);
    const { x, y } = wishes.mouth as { x: number; y: number };
    for (const { name, pos, size, small } of wishes.list) {
      const at = pos.clone().project(wishes.scene.cam);
      // The body of the lantern, and not its light
      const edge = pos
        .clone()
        .add(new Vector3(0.5, 0.5, 0).multiplyScalar(size * small))
        .project(wishes.scene.cam);
      const [across, down] = [Math.abs((at.x + 1) / 2 - x), Math.abs((1 - at.y) / 2 - y)];
      const clear = across > (edge.x - at.x) / 2 || down > (edge.y - at.y) / 2;
      expect(clear, `${name}: ${across.toFixed(2)}, ${down.toFixed(2)}`).toBe(true);
    }
  }
});

it("nothing leaps when others arrive: every lantern moves little by little", () => {
  const wishes = new Wishes(makeScene());
  wishes.show([1]);
  const before = new Map<number, number[]>();
  let count = 1;
  for (let frame = 0; frame < 60 * 9; frame++) {
    // one, then another, and then many at once
    if ([30, 60, 75, 90].includes(frame)) wishes.show(upTo(++count));
    if (frame > 120 && frame % 20 === 0 && count < 150) {
      count += 9;
      wishes.show(upTo(count));
    }
    const warmth = wishes.warmth;
    wishes.step(1 / 60);
    expect(wishes.warmth - warmth, "nor does the light of the sky").toBeLessThan(0.02);
    for (const { name, pos } of wishes.list) {
      const was = before.get(name);
      if (!pos) continue;
      const now: number[] = pos.clone().project(wishes.scene.cam).toArray();
      if (was) {
        const moved = Math.hypot((now[0] as number) - (was[0] as number), (now[1] as number) - (was[1] as number));
        expect(moved, `lantern ${name}, frame ${frame}`).toBeLessThan(0.02);
      }
      before.set(name, now);
    }
  }
});
