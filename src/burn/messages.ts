import type { Viejo } from "../contract";

/** Between these moments after midnight, in milliseconds, each phone asks at its own time. The first name shows up
 *  right after. */
const FIRST_ASK = [700, 4300] as const;
const RETRY_MS = 4000;
const MAX_RETRY_MS = 30_000;

const between = (from: number, to: number) => from + Math.random() * (to - from);

/** The viejo as the server has it now, or null without a connection. */
export async function loadViejo(id: string): Promise<Viejo | null> {
  try {
    const response = await fetch(`/api/viejos/${id}`, { cache: "no-store" });
    return response.ok ? ((await response.json()) as Viejo) : null;
  } catch {
    return null;
  }
}

export const isSealed = ({ contributions }: Viejo) => contributions.some(({ message }) => message === null);

/**
 * Gets the messages once midnight has passed. All the phones reach that second together, so each one waits a bit at
 * random before asking, and longer after each failure. `isLate` is for whoever arrives after the crowd.
 */
export function openMessages(id: string, onOpen: (viejo: Viejo) => void, isLate = false) {
  let retry = RETRY_MS;
  const ask = async () => {
    const viejo = await loadViejo(id);
    if (viejo && !isSealed(viejo)) return onOpen(viejo);
    setTimeout(ask, between(retry / 2, retry * 1.5));
    retry = Math.min(retry * 2, MAX_RETRY_MS);
  };
  setTimeout(ask, isLate ? 0 : between(...FIRST_ASK));
}
