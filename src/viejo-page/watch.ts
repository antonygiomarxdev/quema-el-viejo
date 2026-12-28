import type { Viejo } from "../contract";

const SECOND = 1000;
const MINUTE = 60 * SECOND;

const EVERY = MINUTE;
/** While others are adding things, and for how long after the last one. */
const EVERY_IN_COMPANY = 15 * SECOND;
const COMPANY = 2 * MINUTE;
/** After failures the wait doubles up to here. Cloudflare's daily limit answers 429, and goes straight to it. */
const LONGEST = 16 * MINUTE;
/** A request can hang forever on a bad signal, and the next one waits for it. */
const TOO_LATE = 20 * SECOND;

/** Each phone waits a bit more or a bit less, so they don't all ask in the same second. */
const spread = (wait: number) => wait * (0.75 + Math.random() / 2);

/**
 * Asks now and then if there is anything new and reports only changes. Rests while the page is hidden.
 * Every request counts for the free plan of the whole site, and with none left no viejo opens: the numbers are in
 * docs/contract.md.
 */
export function watchViejo(id: string, onChange: (viejo: Viejo) => void) {
  let last = "";
  let turn = 0;
  let failures = 0;
  let companyUntil = 0;
  let stopped = false;
  let timer: ReturnType<typeof setTimeout> | undefined;

  const waitTime = () => {
    if (failures) return Math.min(EVERY * 2 ** (failures - 1), LONGEST);
    return Date.now() < companyUntil ? EVERY_IN_COMPANY : EVERY;
  };
  const ask = async (cache: RequestCache = "default", mine = false) => {
    clearTimeout(timer);
    if (stopped || document.hidden) return;
    const current = ++turn;
    let status = 0;
    let text = "";
    let viejo: Viejo | undefined;
    try {
      const response = await fetch(`/api/viejos/${id}`, { cache, signal: AbortSignal.timeout(TOO_LATE) });
      status = response.status;
      if (response.ok) {
        text = await response.text();
        viejo = JSON.parse(text) as Viejo;
      }
    } catch {
      // Without a good answer he stays as he was, and it asks again later
    }
    // A late response must not replace a newer one
    if (stopped || current !== turn) return;
    if (status === 404) return stop();
    if (viejo) failures = 0;
    else failures = status === 429 ? Number.POSITIVE_INFINITY : failures + 1;
    const isNew = viejo && text !== last;
    if (isNew && last && !mine) companyUntil = Date.now() + COMPANY;
    timer = setTimeout(ask, spread(waitTime()));
    if (!viejo || !isNew) return;
    last = text;
    onChange(viejo);
  };
  const askNow = () => ask();
  const stop = () => {
    stopped = true;
    clearTimeout(timer);
    document.removeEventListener("visibilitychange", askNow);
    removeEventListener("online", askNow);
  };
  document.addEventListener("visibilitychange", askNow);
  addEventListener("online", askNow);
  ask();
  /** `refresh` asks right away, skipping the browser cache: this phone just changed something. */
  return { refresh: () => ask("reload", true), stop };
}
