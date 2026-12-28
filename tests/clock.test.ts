import { afterEach, beforeEach, expect, it, vi } from "vitest";
import { BURN_MS, phase } from "../src/clock";
import { NICARAGUA_MIDNIGHT } from "../src/contract";

const MINUTE = 60_000;

// A pretend phone: its clock can be wrong, and sleeping stops `performance.now()`
let serverTime: number;
let phoneError: number;
let slept: number;
let trips: (() => Response)[];
let page: EventTarget & { hidden: boolean };

const wait = (ms: number) => {
  serverTime += ms;
};
const sleep = (ms: number) => {
  wait(ms);
  slept += ms;
};
/** A response that takes `going` to reach the server and `coming` to get back. */
const trip =
  (going: number, coming: number, onTheWay = wait) =>
  () => {
    wait(going);
    const response = Response.json(serverTime);
    onTheWay(coming);
    return response;
  };
const offline = () => {
  throw new TypeError("Failed to fetch");
};

/** The clock keeps its state in the module, so each test opens a new page. */
const openPage = () => {
  vi.resetModules();
  return import("../src/clock");
};

beforeEach(() => {
  serverTime = NICARAGUA_MIDNIGHT - 10 * MINUTE;
  phoneError = 0;
  slept = 0;
  trips = [];
  page = Object.assign(new EventTarget(), { hidden: false });
  const start = serverTime;
  vi.useFakeTimers({ toFake: ["setTimeout", "clearTimeout"] });
  vi.spyOn(Date, "now").mockImplementation(() => serverTime + phoneError);
  vi.spyOn(performance, "now").mockImplementation(() => serverTime - start - slept);
  const window = new EventTarget();
  vi.stubGlobal("document", page);
  vi.stubGlobal("addEventListener", window.addEventListener.bind(window));
  vi.stubGlobal(
    "fetch",
    vi.fn(async () => (trips.shift() ?? trip(50, 50))()),
  );
});

afterEach(() => {
  vi.useRealTimers();
  vi.restoreAllMocks();
  vi.unstubAllGlobals();
});

it("changes phase right at midnight and 90 seconds later", () => {
  expect(phase(NICARAGUA_MIDNIGHT, NICARAGUA_MIDNIGHT - 1)).toBe("waiting");
  expect(phase(NICARAGUA_MIDNIGHT, NICARAGUA_MIDNIGHT)).toBe("burning");
  expect(phase(NICARAGUA_MIDNIGHT, NICARAGUA_MIDNIGHT + BURN_MS / 2)).toBe("burning");
  expect(phase(NICARAGUA_MIDNIGHT, NICARAGUA_MIDNIGHT + BURN_MS - 1)).toBe("burning");
  expect(phase(NICARAGUA_MIDNIGHT, NICARAGUA_MIDNIGHT + BURN_MS)).toBe("ashes");
});

it.each([7, -7])("follows the server's time with the phone off by %i minutes", async (minutes) => {
  phoneError = minutes * MINUTE;
  const clock = await openPage();
  expect(await clock.sync()).toBe(true);
  expect(clock.now()).toBe(serverTime);
  wait(5 * MINUTE);
  expect(clock.now()).toBe(serverTime);
});

it("keeps the fastest of four slow responses", async () => {
  trips = [trip(900, 100), trip(130, 110), trip(100, 700), trip(400, 0)];
  const clock = await openPage();
  await clock.sync();
  expect(fetch).toHaveBeenCalledTimes(4);
  expect(Math.abs(clock.now() - serverTime)).toBeLessThanOrEqual(10);
});

it("asks no more after a fast response", async () => {
  trips = [trip(900, 100), trip(150, 50)];
  const clock = await openPage();
  await clock.sync();
  expect(fetch).toHaveBeenCalledTimes(2);
  expect(Math.abs(clock.now() - serverTime)).toBeLessThanOrEqual(100);
});

it("does not ask again on coming back while the clock is right", async () => {
  const clock = await openPage();
  await clock.keepInSync();
  wait(30 * MINUTE);
  page.dispatchEvent(new Event("visibilitychange"));
  expect(fetch).toHaveBeenCalledTimes(1);
  phoneError = MINUTE;
  page.dispatchEvent(new Event("visibilitychange"));
  expect(fetch, "someone moved the phone's clock").toHaveBeenCalledTimes(2);
});

it("ignores changes to the phone's clock", async () => {
  const clock = await openPage();
  await clock.sync();
  phoneError = 30 * MINUTE;
  expect(clock.now()).toBe(serverTime);
});

it("joins the burn already under way when opened halfway through", async () => {
  serverTime = NICARAGUA_MIDNIGHT + 40_000;
  phoneError = -7 * MINUTE;
  const clock = await openPage();
  await clock.sync();
  expect(clock.phase(NICARAGUA_MIDNIGHT, clock.now())).toBe("burning");
});

it("uses the phone's time without a server, and corrects itself when it is back", async () => {
  phoneError = 7 * MINUTE;
  trips = [offline];
  const clock = await openPage();
  await clock.keepInSync();
  expect(clock.now()).toBe(serverTime + phoneError);
  await vi.advanceTimersByTimeAsync(5000);
  expect(clock.now()).toBe(serverTime);
});

it("ignores a response that is not the time", async () => {
  trips = [() => new Response("<h1>Sign in to the Wi-Fi</h1>")];
  const clock = await openPage();
  expect(await clock.sync()).toBe(false);
  trips = [() => Response.json(serverTime - MINUTE, { status: 500 })];
  expect(await clock.sync()).toBe(false);
  expect(clock.now()).toBe(serverTime);
});

it("corrects itself on coming back to the tab after sleeping", async () => {
  phoneError = 7 * MINUTE;
  const clock = await openPage();
  await clock.keepInSync();
  sleep(8 * MINUTE);
  expect(clock.now()).toBe(serverTime - 8 * MINUTE);
  page.dispatchEvent(new Event("visibilitychange"));
  await vi.waitFor(() => expect(clock.now()).toBe(serverTime));
});

it("does not fall behind after sleeping and waking up offline", async () => {
  phoneError = 7 * MINUTE;
  const clock = await openPage();
  await clock.sync();
  sleep(8 * MINUTE);
  trips = [offline];
  expect(await clock.sync()).toBe(false);
  expect(clock.now()).toBe(serverTime);
});

it("ignores a response that was on its way while the phone slept", async () => {
  trips = [trip(50, 5 * MINUTE, sleep)];
  const clock = await openPage();
  expect(await clock.sync()).toBe(false);
  expect(clock.now()).toBe(serverTime);
});
