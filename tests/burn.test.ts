// @vitest-environment happy-dom
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { FUSE, SILENCE, WISHES } from "../design/doll/program.js";
import { DollScene } from "../design/doll/scene.js";
import { mountBurn } from "../src/burn/director";
import { CLOSES_BEFORE, type Contribution, NICARAGUA_MIDNIGHT, type Viejo } from "../src/contract";
import type { Scene } from "../src/landing/scene";

// The clock, the frames and the 3D are pretend. Everything else is what runs on the page.
let second: number;
let frame: () => void;
const scene = {
  setDoll: vi.fn(),
  explode: vi.fn(),
  setFuse: vi.fn(),
  ready: vi.fn(),
  show: vi.fn(),
  setLight: vi.fn(),
};
/** Whether the 3D goes by the clock, or the page has to set off each thing. */
let followsClock = true;
const ask = vi.fn(async (_path?: unknown, _options?: RequestInit) => Response.json(server));
let server: Viejo;

const POWDER: Contribution = { n: 2, author: "Kevin", part: "gunpowder", piece: "rocket", message: "La clase de mate" };
const viejo = (...contributions: Contribution[]): Viejo => ({
  id: "example",
  name: "Don Chepe",
  phrase: null,
  burnsAt: NICARAGUA_MIDNIGHT,
  contributions: [{ n: 1, author: "Tía Nubia", part: "hat", piece: "cap", color: "navy" }, ...contributions],
});
const sealed = (gift: Contribution) => ({ ...gift, message: null });

const at = (time: number) => {
  second = time;
  frame();
};
const text = (selector: string) => document.querySelector(selector)?.textContent ?? "";
const stage = () => document.body.dataset.burn;

function open(first: Viejo, from: number, isComplete = false) {
  second = from;
  const main = document.createElement("main");
  document.body.replaceChildren(main);
  const live = {
    isComplete,
    onSoon: vi.fn(),
    onFuse: vi.fn(),
    onLoad: vi.fn((next: Viejo) => burn.update(next)),
  };
  const burn = mountBurn({
    main,
    scene: { ...scene, followsClock } as unknown as Scene,
    viejo: first,
    seconds: () => second,
    live,
  });
  return live;
}

beforeEach(() => {
  vi.useFakeTimers({ toFake: ["setTimeout", "clearTimeout", "performance"] });
  vi.stubGlobal("requestAnimationFrame", (next: () => void) => {
    frame = next;
    return 0;
  });
  vi.stubGlobal("fetch", ask);
  vi.stubGlobal("scrollTo", vi.fn());
  vi.clearAllMocks();
  delete document.body.dataset.burn;
  server = viejo(sealed(POWDER));
  followsClock = true;
});
afterEach(() => {
  vi.useRealTimers();
  vi.unstubAllGlobals();
  vi.restoreAllMocks();
});

describe("midnight on the page of a viejo", () => {
  it("closes two minutes before, takes over the page for the last one and goes with the clock", async () => {
    const live = open(viejo(sealed(POWDER)), -700);
    expect(live.onSoon).not.toHaveBeenCalled();
    at(-590);
    expect(live.onSoon).toHaveBeenCalledOnce();
    at(-119);
    expect(live.onFuse).toHaveBeenCalledOnce();
    expect(stage(), "the page of every day is still there").toBeUndefined();
    at(-61);
    expect(scene.ready).toHaveBeenCalled();
    expect(scene.setFuse.mock.lastCall?.[0]).toBeGreaterThan(0.9);
    await vi.advanceTimersByTimeAsync(60_000);
    expect(ask, "the final list").toHaveBeenCalledOnce();
    expect(scene.explode).not.toHaveBeenCalled();

    at(-60);
    expect(stage()).toBe("show");
    expect(text(".tick")).toBe("60");
    expect(scene.explode).toHaveBeenCalledOnce();
    const [gifts, options] = scene.explode.mock.lastCall ?? [];
    expect(gifts).toEqual([{ type: "rocket" }]);
    expect(options).toMatchObject({ seed: "example", program: { turns: [{ gifts: [0] }], wishes: [{ wishes: [0] }] } });
    at(-13);
    expect(text(".powder")).toBe("Cohetede Kevin");
    at(-5);
    expect([stage(), text(".tick")]).toEqual(["count", "5"]);
    at(-1);
    expect([stage(), text(".tick"), text(".caption")]).toEqual(["silence", "", ""]);
    at(0);
    expect(stage()).toBe("blast");
    expect(options.clock(), "only the clock tells the scene where it is").toBe(0);
    expect(scene.explode).toHaveBeenCalledOnce();
  });

  it("burns what others added while the page was open, though it was never told", async () => {
    vi.spyOn(Math, "random").mockReturnValue(0);
    open(viejo(sealed(POWDER)), -115);
    server = viejo(sealed(POWDER), { n: 3, author: "Marcela", part: "gunpowder", piece: "crackle" });
    ask.mockImplementationOnce(async () => {
      throw new TypeError("Failed to fetch");
    });
    await vi.advanceTimersByTimeAsync(3000);
    expect(ask).toHaveBeenCalledOnce();
    await vi.advanceTimersByTimeAsync(3000);
    expect(ask, "the first one failed").toHaveBeenCalledTimes(2);
    at(-60);
    expect(scene.explode.mock.lastCall?.[0]).toEqual([{ type: "rocket" }, { type: "crackle" }]);
  });

  it.each([-30, 20])("whoever arrives at second %i sees everything that got in, from there", async (moment) => {
    const late = { ...POWDER, n: 3, author: "Marcela", piece: "crackle" };
    open(viejo(sealed(POWDER)), moment);
    expect(scene.explode, "first the whole list").not.toHaveBeenCalled();
    server = moment < 0 ? viejo(sealed(POWDER), sealed(late)) : viejo(POWDER, late);
    await vi.advanceTimersByTimeAsync(10);
    at(moment + 0.1);
    const [gifts, options] = scene.explode.mock.lastCall ?? [];
    expect(gifts).toEqual([{ type: "rocket" }, { type: "crackle" }]);
    expect(options.clock()).toBe(moment + 0.1);
    expect(ask).toHaveBeenCalledOnce();
  });

  it("doesn't ask for a list that came with the fuse already lit", async () => {
    open(viejo(sealed(POWDER)), -90, true);
    at(-60);
    await vi.advanceTimersByTimeAsync(30_000);
    expect(ask).not.toHaveBeenCalled();
    expect(scene.explode).toHaveBeenCalledOnce();
  });

  it("opens the messages without every phone asking at the same second", async () => {
    const moments = [];
    for (const random of [0, 0.999]) {
      vi.spyOn(Math, "random").mockReturnValue(random);
      open(viejo(sealed(POWDER)), -30, true);
      server = viejo(POWDER);
      ask.mockClear();
      at(0);
      let waited = 0;
      for (; !ask.mock.calls.length && waited < 10_000; waited += 100) await vi.advanceTimersByTimeAsync(100);
      moments.push(waited);
      at(WISHES);
      expect(text(".message")).toBe("La clase de mateKevin");
      await vi.advanceTimersByTimeAsync(60_000);
      expect(ask, "and once is enough").toHaveBeenCalledOnce();
      server = viejo(sealed(POWDER));
    }
    expect(moments[0]).toBeLessThan(1000);
    expect(moments[1]).toBeGreaterThan(4000);
    expect(moments[1]).toBeLessThan(5000);
  });

  it("asks again when the first answer never comes, in time for the burn", async () => {
    open(viejo(sealed(POWDER)), -30, true);
    server = viejo(POWDER);
    ask.mockClear();
    ask.mockImplementationOnce(
      (_path?: unknown, { signal }: RequestInit = {}) =>
        new Promise<Response>((_, reject) => signal?.addEventListener("abort", () => reject(signal.reason))),
    );
    at(0);
    expect(scene.explode, "he doesn't wait for anyone").toHaveBeenCalledOnce();
    await vi.advanceTimersByTimeAsync(20_000);
    expect(ask).toHaveBeenCalledTimes(2);
    at(WISHES);
    expect(text(".message")).toBe("La clase de mateKevin");
  });

  it("stops insisting when the server has no requests left for the day", async () => {
    open(viejo(sealed(POWDER)), -30, true);
    ask.mockImplementation(async () => new Response(null, { status: 429 }));
    at(0);
    await vi.advanceTimersByTimeAsync(10 * 60_000);
    expect(ask).toHaveBeenCalledOnce();
    expect(scene.explode).toHaveBeenCalledOnce();
    ask.mockImplementation(async () => Response.json(server));
  });

  it("without a connection he burns the same, and the messages open when it comes back", async () => {
    ask.mockImplementation(async () => {
      throw new TypeError("Failed to fetch");
    });
    open(viejo(sealed(POWDER)), -30);
    await vi.advanceTimersByTimeAsync(3100);
    expect(ask.mock.calls.length, "without insisting every instant").toBeLessThan(3);
    at(-26.9);
    expect(scene.explode).toHaveBeenCalledOnce();
    at(WISHES);
    expect(text(".caption")).toBe("");
    at(500);
    expect(text(".ashes")).toContain("Los deseos se abren apenas haya señal.");
    server = viejo(POWDER);
    ask.mockImplementation(async () => Response.json(server));
    await vi.advanceTimersByTimeAsync(60_000);
    expect(text(".messages")).toBe("La clase de mateKevin");
  });

  it("the ashes keep the wishes, say who built him and let you see it again", async () => {
    open(viejo(POWDER), 500, true);
    expect(ask, "it came with everything").not.toHaveBeenCalled();
    expect(stage()).toBe("ashes");
    expect(document.documentElement.dataset.theme).toBe("day");
    expect(text(".ashes")).toContain("Don Chepe se quemó a las 12:00. Estos son los deseos que dejó su gente:");
    expect(text(".ashes")).toContain("Lo armaron Tía Nubia y Kevin.");

    document.querySelector<HTMLButtonElement>(".ashes .primary")?.click();
    frame();
    expect(stage()).toBe("show");
    expect(document.documentElement.dataset.theme).toBe("night");
    expect(scene.explode).toHaveBeenCalledTimes(2);
    await vi.advanceTimersByTimeAsync(20_000);
    frame();
    expect(stage(), "all the way to the blast").toBe("blast");
  });

  it("puts him back together when the server says it isn't midnight yet", () => {
    open(viejo(POWDER), 1, true);
    expect(scene.explode).toHaveBeenCalledOnce();
    at(-300);
    expect(stage()).toBeUndefined();
    expect(scene.setDoll).toHaveBeenCalledTimes(2);
  });

  it("offers sound only when there is something to hear", () => {
    const sound = () => document.querySelector<HTMLElement>(".burn-sound")?.hidden === false;
    open(viejo(POWDER), -3600, true);
    expect(sound()).toBe(false);
    at(-300);
    expect(sound()).toBe(true);
    at(500);
    expect(sound()).toBe(false);
  });
});

describe("with a 3D that keeps its own time", () => {
  beforeEach(() => {
    followsClock = false;
  });

  it("the page sets off each gunpowder on its turn, and him so that he bursts at midnight", () => {
    open(viejo(sealed(POWDER), { n: 3, author: "Marcela", part: "gunpowder", piece: "crackle" }), -60, true);
    expect(text(".tick"), "the countdown is the one of the page").toBe("60");
    for (let time = -59; time < SILENCE; time += 0.1) at(time);
    expect(scene.show.mock.calls.map(([piece]) => piece)).toEqual(["crackle", "rocket"]);
    expect(scene.explode, "not a minute early").not.toHaveBeenCalled();
    at(SILENCE);
    expect(scene.explode).toHaveBeenCalledOnce();
    expect(scene.explode.mock.lastCall?.[0], "they already went off").toEqual([]);
    for (let time = SILENCE; time < 100; time += 0.5) at(time);
    expect(scene.explode).toHaveBeenCalledOnce();
    expect(stage()).toBe("ashes");
    expect(text(".ashes")).toContain("Don Chepe se quemó a las 12:00.");
  });

  it("keeps the night until the wishes have been read", () => {
    open(viejo(POWDER), 1, true);
    scene.explode.mock.lastCall?.[1].dawn();
    expect(scene.setLight.mock.lastCall).toEqual(["night"]);
    at(WISHES);
    expect(text(".message")).toBe("La clase de mateKevin");
    expect(document.documentElement.dataset.theme).toBe("night");
    at(500);
    expect(scene.setLight.mock.lastCall).toEqual(["day"]);
    expect(document.documentElement.dataset.theme).toBe("day");
  });

  it("whoever arrives late sees him burst right away, and again when asked", () => {
    open(viejo(POWDER), 500, true);
    expect(scene.explode).toHaveBeenCalledOnce();
    expect(stage()).toBe("ashes");
    document.querySelector<HTMLButtonElement>(".ashes .primary")?.click();
    frame();
    expect(stage()).toBe("show");
    expect(scene.explode).toHaveBeenCalledOnce();
    vi.advanceTimersByTime(20_000);
    frame();
    expect(scene.explode).toHaveBeenCalledTimes(2);
  });

  it("the 3D takes from SILENCE to midnight to burst", () => {
    const queue: [number, () => void][] = [];
    const fx = { amount: 1, calm: 1, later: (time: number, run: () => void) => queue.push([time, run]) };
    // Only the times matter: everything else he is asked to do does nothing
    const parts = {
      fx,
      burned: false,
      motion: { hush() {} },
      ember: {},
      glow: {},
      ready() {},
      setLight() {},
      setFuse() {},
    };
    const boom = () => {
      throw new Error("boom");
    };
    DollScene.prototype.explode.call(parts as unknown as DollScene, [], { boom });
    const burst = queue.filter(([time]) => time === -SILENCE);
    expect(burst).toHaveLength(1);
    expect(burst[0]?.[1]).toThrow("boom");
  });
});

it("the page and the server agree on when the fuse is lit", () => {
  expect(-FUSE * 1000).toBe(CLOSES_BEFORE);
});
