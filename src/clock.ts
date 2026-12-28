// The time of the burn: the server's, the same on every phone. How to use it is in docs/contract.md.

export const BURN_MS = 90_000;

export type Phase = "waiting" | "burning" | "ashes";

/** Where a viejo stands. Ask on every frame: a long `setTimeout` runs late in a background tab. */
export function phase(burnsAt: number, now: number): Phase {
  if (now < burnsAt) return "waiting";
  return now < burnsAt + BURN_MS ? "burning" : "ashes";
}

const SAMPLES = 4;
/** With a trip this short the time is at most a tenth of a second off, and asking again only spends requests. */
const GOOD_TRIP_MS = 200;
/** A response slower than this is no good for telling the time. */
const MAX_TRIP_MS = 3000;

/** What to add to `performance.now()` to get the server's time. */
let offset: number | undefined;
/** What to add to the phone's clock to make it right. */
let phoneError = 0;

/** The corrected time, in milliseconds. Until the server answers, it is the phone's. */
export const now = () => (offset === undefined ? Date.now() : performance.now() + offset);

/** Asks for the time once. `trip` is how long it took; `offset` goes on top of `performance.now()`. */
async function measure() {
  const start = performance.now();
  const phoneStart = Date.now();
  const response = await fetch("/api/time", { cache: "no-store", signal: AbortSignal.timeout(MAX_TRIP_MS) });
  const time: unknown = await response.json();
  if (!response.ok || typeof time !== "number") throw new Error("The server did not give the time");
  const end = performance.now();
  // `performance.now()` stops if the phone sleeps halfway through. Its clock does not, and that gives it away
  const trip = Math.max(end - start, Date.now() - phoneStart);
  if (trip > MAX_TRIP_MS) throw new Error("The time arrived too late");
  return { trip, offset: time + trip / 2 - end };
}

/** Sets the clock by the server. Resolves to whether it worked; never rejects. */
export async function sync(): Promise<boolean> {
  let best: Awaited<ReturnType<typeof measure>> | undefined;
  try {
    for (let i = 0; i < SAMPLES; i++) {
      const sample = await measure();
      if (!best || sample.trip < best.trip) best = sample;
      if (best.trip <= GOOD_TRIP_MS) break;
    }
  } catch {
    // Don't insist without a connection: whatever arrived is enough
  }
  if (best) {
    offset = best.offset;
    phoneError = now() - Date.now();
    return true;
  }
  // If the phone slept, `performance.now()` fell behind. Its clock tells by how much
  if (offset !== undefined) offset = Math.max(offset, Date.now() + phoneError - performance.now());
  return false;
}

/** Whether the phone slept or someone moved its clock. While both clocks agree, there is nothing to ask. */
const isOff = () => offset === undefined || Math.abs(Date.now() + phoneError - now()) > GOOD_TRIP_MS;

const RETRY_MS = 3000;
const MAX_RETRY_MS = 60_000;

let first: Promise<unknown> | undefined;
let running: Promise<void> | undefined;
let retry: ReturnType<typeof setTimeout> | undefined;

function syncUntilDone(wait = RETRY_MS): Promise<void> {
  running ??= attempt(wait).finally(() => {
    running = undefined;
  });
  return running;
}

async function attempt(wait: number) {
  clearTimeout(retry);
  // Each phone waits a different time, so they don't all hit a struggling server at once
  if (!(await sync()))
    retry = setTimeout(() => syncUntilDone(Math.min(wait * 2, MAX_RETRY_MS)), wait * (0.5 + Math.random()));
}

/** Resolves when nobody is asking for the time. After the phone wakes up, `now()` is only good from there on. */
export const whenInSync = () => running ?? Promise.resolve();

/**
 * Keeps the clock right while the page is open: on load, on coming back to it after the phone slept
 * and on getting the connection back.
 * Safe to call many times. Resolves after the first attempt, whether the server answered or not.
 */
export function keepInSync() {
  if (!first) {
    first = syncUntilDone();
    document.addEventListener("visibilitychange", () => !document.hidden && isOff() && syncUntilDone());
    addEventListener("pageshow", (event) => event.persisted && syncUntilDone());
    addEventListener("online", () => syncUntilDone());
  }
  return first;
}
