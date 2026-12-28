// @vitest-environment happy-dom
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { FUSE } from "../design/doll/program.js";
import { mountBurn } from "../src/burn/director";
import { type Contribution, LAST_MINUTE, NICARAGUA_MIDNIGHT, type Viejo } from "../src/contract";
import type { Scene } from "../src/landing/scene";

// The clock, the frames and the 3D are pretend. Everything else is what runs on the page.
let second: number;
let frame: () => void;
const scene = { setDoll: vi.fn(), explode: vi.fn(), setFuse: vi.fn(), ready: vi.fn(), anticipate: vi.fn() };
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
  const burn = mountBurn({ main, scene: scene as unknown as Scene, viejo: first, seconds: () => second, live });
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
});
afterEach(() => {
  vi.useRealTimers();
  vi.unstubAllGlobals();
  vi.restoreAllMocks();
});

describe("midnight on the page of a viejo", () => {
  it("closes in the last minute, burns the fuse and sets him off right at midnight", async () => {
    const live = open(viejo(sealed(POWDER)), -700);
    expect(live.onSoon).not.toHaveBeenCalled();
    at(-590);
    expect(live.onSoon).toHaveBeenCalledOnce();
    expect(stage()).toBeUndefined();
    at(-60);
    expect(live.onFuse).toHaveBeenCalledOnce();
    expect(text(".tick")).toBe("1:00");
    at(-5);
    expect(text(".tick")).toBe("5");
    expect(scene.ready).toHaveBeenCalled();
    expect(scene.setFuse.mock.lastCall?.[0]).toBeGreaterThan(0.9);
    await vi.advanceTimersByTimeAsync(LAST_MINUTE);
    at(-0.01);
    expect(scene.explode).not.toHaveBeenCalled();
    at(0);
    expect(scene.explode).toHaveBeenCalledOnce();
    const [gifts, options] = scene.explode.mock.lastCall ?? [];
    expect(gifts).toEqual([{ type: "rocket" }]);
    expect(options).toMatchObject({ seed: "example", program: { turns: [{ gifts: [0] }] } });
    expect(text(".caption")).toBe("¡Las doce!");
    at(3);
    expect(options.clock()).toBe(3);
  });

  it("burns what others added while the page was open, though it was never told", async () => {
    vi.spyOn(Math, "random").mockReturnValue(0);
    open(viejo(sealed(POWDER)), -50);
    server = viejo(sealed(POWDER), { n: 3, author: "Marcela", part: "gunpowder", piece: "crackle" });
    ask.mockImplementationOnce(async () => {
      throw new TypeError("Failed to fetch");
    });
    await vi.advanceTimersByTimeAsync(5000);
    expect(ask, "the first one failed").toHaveBeenCalledTimes(2);
    at(0);
    expect(scene.explode.mock.lastCall?.[0]).toEqual([{ type: "rocket" }, { type: "crackle" }]);
  });

  it("whoever arrives late burns with everything that got in, at the second it is", async () => {
    const late = { ...POWDER, n: 3, author: "Marcela", piece: "crackle" };
    open(viejo(sealed(POWDER)), 20);
    expect(scene.explode, "first the whole list").not.toHaveBeenCalled();
    server = viejo(POWDER, late);
    await vi.advanceTimersByTimeAsync(10);
    at(20.1);
    const [gifts, options] = scene.explode.mock.lastCall ?? [];
    expect(gifts).toEqual([{ type: "rocket" }, { type: "crackle" }]);
    expect(options.clock()).toBe(20.1);
  });

  it("opens the messages without every phone asking at the same second", async () => {
    const moments = [];
    for (const random of [0, 0.999]) {
      vi.spyOn(Math, "random").mockReturnValue(random);
      open(viejo(sealed(POWDER)), -30);
      await vi.advanceTimersByTimeAsync(30_000);
      server = viejo(POWDER);
      ask.mockClear();
      at(0);
      let waited = 0;
      for (; !ask.mock.calls.length && waited < 10_000; waited += 100) await vi.advanceTimersByTimeAsync(100);
      moments.push(waited);
      at(6);
      expect(text(".message")).toBe("La clase de mateCohete de Kevin");
      await vi.advanceTimersByTimeAsync(60_000);
      expect(ask, "and once is enough").toHaveBeenCalledOnce();
      server = viejo(sealed(POWDER));
    }
    expect(moments[0]).toBeLessThan(1000);
    expect(moments[1]).toBeGreaterThan(4000);
    expect(moments[1]).toBeLessThan(5000);
  });

  it("asks again when the first answer never comes, in time for the burn", async () => {
    open(viejo(sealed(POWDER)), -30);
    await vi.advanceTimersByTimeAsync(30_000);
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
    at(6);
    expect(text(".message")).toBe("La clase de mateCohete de Kevin");
  });

  it("stops insisting when the server has no requests left for the day", async () => {
    open(viejo(sealed(POWDER)), -30);
    await vi.advanceTimersByTimeAsync(30_000);
    ask.mockClear();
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
    await vi.advanceTimersByTimeAsync(30_000);
    at(0);
    await vi.advanceTimersByTimeAsync(3100);
    at(3.1);
    expect(scene.explode).toHaveBeenCalledOnce();
    at(6);
    expect(text(".powder")).toBe("Cohetede Kevin");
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
    expect(stage()).toBe("count");
    expect(text(".tick")).toBe("5");
    expect(document.documentElement.dataset.theme).toBe("night");
    await vi.advanceTimersByTimeAsync(5100);
    frame();
    expect(scene.explode).toHaveBeenCalledTimes(2);
    expect(scene.explode.mock.lastCall?.[1].clock()).toBeCloseTo(0.1, 1);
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

it("the page and the server agree on when the last minute starts", () => {
  expect(FUSE * 1000).toBe(LAST_MINUTE);
});
