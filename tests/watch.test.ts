import { afterEach, beforeEach, expect, it, vi } from "vitest";
import viejo from "../fixtures/family-viejo.json";
import { watchViejo } from "../src/viejo-page/watch";

const page = Object.assign(new EventTarget(), { hidden: false });
let answer: () => Promise<Response>;
const ask = vi.fn(() => answer());

beforeEach(() => {
  vi.useFakeTimers();
  vi.stubGlobal("document", page);
  vi.stubGlobal("fetch", ask);
  page.hidden = false;
  ask.mockClear();
  answer = async () => Response.json(viejo);
});
afterEach(() => vi.useRealTimers());

it("news arrives in under 20 seconds, and only changes are reported", async () => {
  const onChange = vi.fn();
  const watch = watchViejo("example", onChange);
  await vi.advanceTimersByTimeAsync(40_000);
  expect(onChange).toHaveBeenCalledTimes(1);

  answer = async () => Response.json({ ...viejo, contributions: [] });
  await vi.advanceTimersByTimeAsync(20_000);
  expect(onChange).toHaveBeenCalledTimes(2);
  expect(onChange).toHaveBeenLastCalledWith({ ...viejo, contributions: [] });
  watch.stop();
});

it("uses no data while hidden, and catches up on return", async () => {
  const watch = watchViejo("example", vi.fn());
  page.hidden = true;
  await vi.advanceTimersByTimeAsync(60_000);
  expect(ask).toHaveBeenCalledTimes(1);
  page.hidden = false;
  page.dispatchEvent(new Event("visibilitychange"));
  expect(ask).toHaveBeenCalledTimes(2);
  watch.stop();
});

it("keeps asking after losing the connection, and stops once the viejo is deleted", async () => {
  answer = () => Promise.reject(new Error("offline"));
  watchViejo("example", vi.fn());
  await vi.advanceTimersByTimeAsync(15_000);
  expect(ask).toHaveBeenCalledTimes(2);
  answer = async () => new Response(null, { status: 404 });
  await vi.advanceTimersByTimeAsync(60_000);
  expect(ask).toHaveBeenCalledTimes(3);
});

it("loads the page again when a moderator hides him, so nothing of him stays on the screen", async () => {
  const reload = vi.fn();
  vi.stubGlobal("location", { reload });
  const onChange = vi.fn();
  watchViejo("example", onChange);
  await vi.advanceTimersByTimeAsync(1000);
  answer = async () => Response.json({ error: "Este viejo no está a la vista." }, { status: 410 });
  await vi.advanceTimersByTimeAsync(60_000);
  expect(reload).toHaveBeenCalledOnce();
  expect(onChange).toHaveBeenCalledOnce();
  expect(ask).toHaveBeenCalledTimes(2);
});
