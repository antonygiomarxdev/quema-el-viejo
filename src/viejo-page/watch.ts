import type { Viejo } from "../contract";

const EVERY = 15_000;

/** Asks every 15 seconds if there is anything new and reports only changes. Rests while the page is hidden. */
export function watchViejo(id: string, onChange: (viejo: Viejo) => void) {
  let last = "";
  const ask = async () => {
    if (document.hidden) return;
    try {
      const response = await fetch(`/api/viejos/${id}`);
      if (response.status === 404) return stop();
      if (!response.ok) return;
      const text = await response.text();
      if (text !== last) onChange(JSON.parse(text) as Viejo);
      last = text;
    } catch {
      // Losing the connection costs nothing: it asks again on the next turn
    }
  };
  const timer = setInterval(ask, EVERY);
  const stop = () => {
    clearInterval(timer);
    document.removeEventListener("visibilitychange", ask);
  };
  document.addEventListener("visibilitychange", ask);
  ask();
  return { ask, stop };
}
