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

describe("the canvas", () => {
  it("is never erased without drawing again", () => {
    const scene = makeScene();
    const setSize = vi.fn();
    const render = vi.fn();
    const canvas = { width: 100, height: 100 };
    Object.assign(scene, {
      r: {
        domElement: canvas,
        getPixelRatio: () => 1,
        setPixelRatio() {},
        setSize,
        render,
        shadowMap: {},
      },
      cam: {},
      place() {},
      reflect() {},
      setLight() {},
      waiting: Promise.resolve(),
    });
    scene.fx.dots = { material: { uniforms: { e: {} } } };
    scene.resize(200, 200, 1);
    scene.draw();
    expect(setSize).not.toHaveBeenCalled();
    scene.waiting = null;
    scene.draw();
    expect(setSize).toHaveBeenCalledOnce();
    expect(render).toHaveBeenCalledOnce();
  });
});

describe("the shadow", () => {
  function makeDrawing() {
    const scene = makeScene();
    const shadowMap = { needsUpdate: false };
    const fresh: boolean[] = [];
    const canvas = { width: 1, height: 1 };
    Object.assign(scene, {
      r: { domElement: canvas, getPixelRatio: () => 1, render: () => fresh.push(shadowMap.needsUpdate), shadowMap },
      size: [1, 1, 1],
      reflect() {},
      setLight() {},
      live: true,
      shadowEach: 3,
    });
    return { scene, fresh };
  }

  it("is new in every frame while he turns, so the edges don't flicker", () => {
    const { scene, fresh } = makeDrawing();
    scene.swift = true;
    for (let i = 0; i < 6; i++) scene.draw();
    expect(fresh).toEqual([true, true, true, true, true, true]);
  });

  it("is new only now and then while he just breathes", () => {
    const { scene, fresh } = makeDrawing();
    scene.swift = false;
    for (let i = 0; i < 6; i++) scene.draw();
    expect(fresh.filter(Boolean)).toHaveLength(2);
  });
});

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

  it("waits for him to finish a gesture before changing anything", () => {
    const scene = makeScene();
    scene.busy = true;
    draw(scene, 200, 45);
    expect(scene.level).toBe(0);
    scene.busy = false;
    draw(scene, 41, FRAME);
    expect(scene.level).toBe(1);
  });

  it("only loses sparks while he explodes", () => {
    const scene = makeScene();
    scene.burned = true;
    draw(scene, 100, 45);
    expect(scene.level).toBe(0);
    expect(scene.fx.amount).toBeLessThan(1);
  });
});
