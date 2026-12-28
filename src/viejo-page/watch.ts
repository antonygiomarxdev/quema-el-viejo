import type { Viejo } from "../contract";

const EVERY = 15_000;

/** Asks every 15 seconds if there is anything new and reports only changes. Rests while the page is hidden. */
export function watchViejo(id: string, onChange: (viejo: Viejo) => void) {
  let last = "";
  let turn = 0;
  const ask = async (cache: RequestCache = "default") => {
    if (document.hidden) return;
    const mine = ++turn;
    try {
      const response = await fetch(`/api/viejos/${id}`, { cache });
      if (response.status === 404) return stop();
      if (response.status === 410) {
        // A moderator hid it: the page that comes back says so, and nothing of it stays on the screen
        stop();
        return location.reload();
      }
      if (!response.ok) return;
      const text = await response.text();
      // A late response must not replace a newer one
      if (mine !== turn || text === last) return;
      last = text;
      onChange(JSON.parse(text) as Viejo);
    } catch {
      // Losing the connection costs nothing: it asks again on the next turn
    }
  };
  const onVisible = () => ask();
  const timer = setInterval(ask, EVERY);
  const stop = () => {
    clearInterval(timer);
    document.removeEventListener("visibilitychange", onVisible);
  };
  document.addEventListener("visibilitychange", onVisible);
  ask();
  /** `refresh` asks right away, skipping the browser cache. */
  return { refresh: () => ask("reload"), stop };
}
