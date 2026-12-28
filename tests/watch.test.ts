import { afterEach, beforeEach, expect, it, vi } from "vitest";
import viejo from "../fixtures/family-viejo.json";
import { watchViejo } from "../src/viejo-page/watch";

const MINUTE = 60_000;
const page = Object.assign(new EventTarget(), { hidden: false });
const phone = new EventTarget();
let answer: () => Promise<Response>;
let watch: ReturnType<typeof watchViejo>;
const ask = vi.fn(() => answer());
const onChange = vi.fn();

const pass = (minutes: number) => vi.advanceTimersByTimeAsync(minutes * MINUTE);
const open = async () => {
  watch = watchViejo("example", onChange);
  await pass(0);
};
/** How many times it asks in this many minutes. */
const asksIn = async (minutes: number) => {
  ask.mockClear();
  await pass(minutes);
  return ask.mock.calls.length;
};
const comeBack = () => page.dispatchEvent(new Event("visibilitychange"));
const refuse = (status: number) => async () => new Response("error code: 1027", { status });
let pieces = 0;
const addPiece = () => {
  const contributions = Array(++pieces).fill(viejo.contributions[0]);
  answer = async () => Response.json({ ...viejo, contributions });
};

beforeEach(() => {
  vi.useFakeTimers();
  vi.stubGlobal("document", page);
  vi.stubGlobal("addEventListener", phone.addEventListener.bind(phone));
  vi.stubGlobal("removeEventListener", phone.removeEventListener.bind(phone));
  vi.stubGlobal("fetch", ask);
  page.hidden = false;
  ask.mockClear();
  onChange.mockClear();
  answer = async () => Response.json(viejo);
});
afterEach(() => {
  watch.stop();
  vi.restoreAllMocks();
  vi.unstubAllGlobals();
  vi.useRealTimers();
});

it("asks about once a minute while nothing happens, and reports only changes", async () => {
  await open();
  const asks = await asksIn(60);
  expect(asks).toBeGreaterThan(48);
  expect(asks).toBeLessThanOrEqual(80);
  expect(onChange).toHaveBeenCalledTimes(1);
});

it("asks faster while others are adding things, and calms down after", async () => {
  await open();
  addPiece();
  await pass(1.25);
  expect(onChange).toHaveBeenCalledTimes(2);
  addPiece();
  await pass(0.32);
  expect(onChange, "the next piece shows up in under 20 seconds").toHaveBeenCalledTimes(3);
  await pass(4);
  expect(await asksIn(10)).toBeLessThanOrEqual(14);
});

it("shows at once what this phone adds, and that is no reason to ask faster", async () => {
  await open();
  addPiece();
  watch.refresh();
  await pass(0);
  expect(onChange).toHaveBeenCalledTimes(2);
  expect(await asksIn(10)).toBeLessThanOrEqual(14);
});

it("never has two phones asking in step", async () => {
  const waits = vi.spyOn(globalThis, "setTimeout");
  await open();
  await pass(10);
  expect(new Set(waits.mock.calls.map(([, wait]) => wait)).size).toBe(waits.mock.calls.length);
});

it("uses no data while hidden, and catches up on return", async () => {
  await open();
  page.hidden = true;
  comeBack();
  expect(await asksIn(60)).toBe(0);
  page.hidden = false;
  comeBack();
  expect(ask).toHaveBeenCalledTimes(1);
});

it("waits longer after each failure, and asks as soon as the connection is back", async () => {
  answer = () => Promise.reject(new Error("offline"));
  await open();
  expect(await asksIn(120)).toBeLessThanOrEqual(15);
  answer = async () => Response.json(viejo);
  phone.dispatchEvent(new Event("online"));
  await pass(0);
  expect(onChange).toHaveBeenCalledTimes(1);
  expect(await asksIn(10), "back to normal").toBeGreaterThanOrEqual(8);
});

it("almost stops asking once the daily limit is reached, keeps what it shows and recovers alone", async () => {
  await open();
  answer = refuse(429);
  await pass(1.25);
  expect(await asksIn(60)).toBeLessThanOrEqual(5);
  expect(onChange).toHaveBeenCalledTimes(1);
  addPiece();
  await pass(20);
  expect(onChange).toHaveBeenCalledTimes(2);
});

it("goes on after an answer that is not a viejo", async () => {
  answer = async () => new Response("<h1>Sign in to the Wi-Fi</h1>");
  await open();
  answer = async () => Response.json(viejo);
  await pass(1.25);
  expect(onChange).toHaveBeenCalledTimes(1);
});

it("stops for good once the viejo is deleted", async () => {
  await open();
  answer = refuse(404);
  await pass(1.25);
  comeBack();
  expect(await asksIn(60)).toBe(0);
});
