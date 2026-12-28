import type { Viejo } from "../contract";

/** Going to another app and right back, in milliseconds, is no reason to ask again. */
const FLOOR = 10_000;
/** A request can hang forever on a bad signal. */
const TOO_LATE = 8000;

/**
 * Asks for the viejo when the page opens and when the person or the connection comes back, and reports only changes.
 * It never asks on a timer: each request counts for the free plan of the whole site, as docs/contract.md explains.
 */
export function watchViejo(id: string, onChange: (viejo: Viejo) => void) {
  let last = "";
  let turn = 0;
  let answeredAt = Number.NEGATIVE_INFINITY;

  const ask = async (cache: RequestCache = "default") => {
    const mine = ++turn;
    try {
      const response = await fetch(`/api/viejos/${id}`, { cache, signal: AbortSignal.timeout(TOO_LATE) });
      if (response.status === 404) return stop();
      if (response.status === 410) {
        // Hidden by a moderator: the page that comes back says so, and nothing of him stays on the screen
        stop();
        return location.reload();
      }
      if (!response.ok) return;
      const text = await response.text();
      // A late response must not replace a newer one
      if (mine !== turn) return;
      const viejo = JSON.parse(text) as Viejo;
      answeredAt = Date.now();
      if (text === last) return;
      last = text;
      onChange(viejo);
    } catch {
      // Without an answer he stays as he was, until the next time they come back
    }
  };
  const comeBack = () => {
    if (!document.hidden && Date.now() - answeredAt >= FLOOR) ask();
  };
  const stop = () => {
    document.removeEventListener("visibilitychange", comeBack);
    removeEventListener("online", comeBack);
  };
  document.addEventListener("visibilitychange", comeBack);
  addEventListener("online", comeBack);
  /**
   * `opened` resolves once the first request ends, well or badly. `refresh` asks right away, skipping the browser
   * cache, and works even after `stop`, which ends the rest.
   */
  return { opened: ask(), refresh: () => ask("reload"), stop };
}
