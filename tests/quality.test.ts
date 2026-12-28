// @vitest-environment happy-dom
import { beforeEach, describe, expect, it, vi } from "vitest";

const { DollScene } = await import("../design/doll.js");

const FRAME = 1000 / 60;

/** The scene without its drawing: only what decides how much to ask of the phone. */
function makeScene(level = 0) {
  const scene = Object.create(DollScene.prototype);
  scene.fx = { amount: 1, busy: false, queue: [] };
  scene.setLevel = vi.fn((next: number) => {
    scene.level = next;
  });
  Object.defineProperty(scene, "busy", { value: false, writable: true });
  scene.level = level;
  scene.steady();
  return scene;
}
const draw = (scene: ReturnType<typeof makeScene>, frames: number, gap: number) => {
  for (let i = 0; i < frames; i++) scene.measure(gap, FRAME);
};

beforeEach(() => sessionStorage.clear());

describe("quality on a phone", () => {
  it("stays the same after one long pause", () => {
    const scene = makeScene();
    draw(scene, 60, FRAME);
    draw(scene, 1, 900);
    draw(scene, 60, FRAME);
    expect(scene.level).toBe(0);
  });

  it("goes down one step when the frames keep arriving late", () => {
    const scene = makeScene();
    draw(scene, 100, 45);
    expect(scene.level).toBe(1);
    expect(sessionStorage.getItem("quality")).toBe("1");
  });

  it("comes back up when the phone can", () => {
    const scene = makeScene(3);
    draw(scene, 1200, FRAME);
    expect(scene.level).toBe(0);
  });

  it("doesn't insist on a step the phone couldn't hold", () => {
    const scene = makeScene(2);
    draw(scene, 340, FRAME);
    expect(scene.level).toBe(1);
    draw(scene, 100, 45);
    expect(scene.level).toBe(2);
    draw(scene, 2000, FRAME);
    expect(scene.level).toBe(2);
  });

  it("only loses sparks while he explodes", () => {
    const scene = makeScene();
    scene.burned = true;
    draw(scene, 100, 45);
    expect(scene.level).toBe(0);
    expect(scene.fx.amount).toBeLessThan(1);
  });
});
