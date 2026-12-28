import { describe, expect, it, vi } from "vitest";

vi.stubGlobal("document", { createElement: () => ({ getContext: () => null }) });
const { DollScene, isSideways } = await import("../design/doll.js");

function makeScene() {
  const scene = Object.create(DollScene.prototype);
  const canvas = { width: 300, height: 150 };
  const render = vi.fn();
  Object.assign(scene, {
    r: {
      domElement: canvas,
      getPixelRatio: () => 1,
      setPixelRatio() {},
      setSize: (width: number, height: number) => Object.assign(canvas, { width, height }),
      render,
      shadowMap: {},
    },
    cam: {},
    fx: { dots: { material: { uniforms: { e: {} } } } },
    place() {},
    reflect() {},
    setLight() {},
    onShown: vi.fn(),
  });
  return { scene, render };
}

describe("when the page opens", () => {
  it("draws nothing until it knows the size of its place", () => {
    const { scene, render } = makeScene();
    scene.draw(); // the finishes are ready before the canvas is on the page
    expect(render).not.toHaveBeenCalled();
    expect(scene.onShown).not.toHaveBeenCalled();
    scene.resize(372, 480, 1);
    scene.draw();
    expect(render).toHaveBeenCalledOnce();
  });

  it("says only once that there is something to see", () => {
    const { scene } = makeScene();
    scene.resize(372, 480, 1);
    scene.draw();
    scene.draw();
    expect(scene.onShown).toHaveBeenCalledOnce();
  });
});

describe("a finger on him", () => {
  it.each([
    [20, 0, "straight"],
    [20, 12, "a bit crooked"],
    [-15, 19, "diagonal, a bit more down than sideways"],
  ])("turns him when it goes sideways: %i, %i (%s)", (x, y) => {
    expect(isSideways(x, y)).toBe(true);
  });

  it.each([
    [0, 20, "straight"],
    [8, 20, "with the natural curve of a thumb"],
    [-12, -20, "crooked"],
  ])("moves the page when it goes up or down: %i, %i (%s)", (x, y) => {
    expect(isSideways(x, y)).toBe(false);
  });

  it("decides nothing before it moves", () => {
    expect(isSideways(0, 0)).toBeNull();
  });
});
