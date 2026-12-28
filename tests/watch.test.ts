import { afterEach, beforeEach, expect, it, vi } from "vitest";
import viejo from "../fixtures/family-viejo.json";
import { watchViejo } from "../src/viejo-page/watch";

const page = Object.assign(new EventTarget(), { hidden: false });
const phone = new EventTarget();
const reload = vi.fn();
const onChange = vi.fn();
let answer: () => Promise<Response>;
const ask = vi.fn(() => answer());
let watch: ReturnType<typeof watchViejo>;

const pass = (seconds: number) => vi.advanceTimersByTimeAsync(seconds * 1000);
/** Goes to another app for that many seconds. */
const leaveFor = async (seconds: number) => {
  page.hidden = true;
  page.dispatchEvent(new Event("visibilitychange"));
  await pass(seconds);
  page.hidden = false;
  page.dispatchEvent(new Event("visibilitychange"));
  await pass(0);
};
const answerWith = (status: number) => {
  answer = async () => Response.json({}, { status });
};
const emptied = { ...viejo, contributions: [] };

beforeEach(async () => {
  vi.useFakeTimers();
  vi.stubGlobal("document", page);
  vi.stubGlobal("addEventListener", phone.addEventListener.bind(phone));
  vi.stubGlobal("removeEventListener", phone.removeEventListener.bind(phone));
  vi.stubGlobal("location", { reload });
  vi.stubGlobal("fetch", ask);
  vi.clearAllMocks();
  answer = async () => Response.json(viejo);
  watch = watchViejo("example", onChange);
  await pass(0);
});
afterEach(() => {
  watch.stop();
  vi.unstubAllGlobals();
  vi.useRealTimers();
});

it("asks once on opening and never again while the page just stays there", async () => {
  await pass(3600);
  expect(ask).toHaveBeenCalledTimes(1);
  expect(onChange).toHaveBeenCalledExactlyOnceWith(viejo);
});

it("catches up on coming back, and reports only changes", async () => {
  await leaveFor(60);
  expect(ask).toHaveBeenCalledTimes(2);
  expect(onChange).toHaveBeenCalledTimes(1);
  answer = async () => Response.json(emptied);
  await leaveFor(60);
  expect(onChange).toHaveBeenLastCalledWith(emptied);
});

it("does not ask each time someone switches apps quickly", async () => {
  await leaveFor(12);
  for (let i = 0; i < 4; i++) await leaveFor(2);
  expect(ask).toHaveBeenCalledTimes(2);
});

it("asks right away when told to, even after it stopped", async () => {
  watch.refresh();
  expect(ask).toHaveBeenCalledTimes(2);
  watch.stop();
  watch.refresh();
  expect(ask).toHaveBeenCalledTimes(3);
  await leaveFor(60);
  expect(ask, "coming back no longer counts").toHaveBeenCalledTimes(3);
});

it.each([
  ["without a connection", () => Promise.reject(new Error("offline"))],
  ["once the daily limit is reached", async () => new Response("error code: 1027", { status: 429 })],
  ["behind the sign-in page of a Wi-Fi", async () => new Response("<h1>Sign in</h1>")],
])("%s, keeps him as he was and asks as soon as the connection is back", async (_, failed) => {
  answer = failed;
  await leaveFor(60);
  expect(onChange).toHaveBeenCalledTimes(1);
  answer = async () => Response.json(emptied);
  phone.dispatchEvent(new Event("online"));
  await pass(0);
  expect(onChange).toHaveBeenLastCalledWith(emptied);
});

it("stops for good once the viejo is deleted", async () => {
  answerWith(404);
  await leaveFor(60);
  await leaveFor(60);
  expect(ask).toHaveBeenCalledTimes(2);
});

it("loads the page again when a moderator hides him, whichever request finds out", async () => {
  answerWith(410);
  await leaveFor(60);
  expect(reload).toHaveBeenCalledTimes(1);
  watch.refresh();
  await pass(0);
  expect(reload).toHaveBeenCalledTimes(2);
  expect(onChange).toHaveBeenCalledTimes(1);
});
