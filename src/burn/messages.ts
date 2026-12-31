import type { Viejo } from "../contract";

/** Between these moments after midnight, in milliseconds, each phone asks at its own time. The first name shows up
 *  right after. */
const FIRST_ASK = [700, 4300] as const;
const RETRY_MS = 4000;
/** The wait doubles up to here. With no requests left for the day the server answers 429, and it goes straight to it. */
const LONGEST_RETRY_MS = 16 * 60_000;
/** On a bad signal a request can hang forever, and the burn is short. */
const TOO_LATE_MS = 6000;
const NO_MORE_TODAY = 429;

const between = (from: number, to: number) => from + Math.random() * (to - from);

async function ask(id: string): Promise<{ viejo: Viejo | null; status: number }> {
  const patience = new AbortController();
  const timer = setTimeout(() => patience.abort(), TOO_LATE_MS);
  try {
    const response = await fetch(`/api/viejos/${id}`, { cache: "no-store", signal: patience.signal });
    return { viejo: response.ok ? ((await response.json()) as Viejo) : null, status: response.status };
  } catch {
    return { viejo: null, status: 0 };
  } finally {
    clearTimeout(timer);
  }
}

/** The viejo as the server has it now, or null without a good answer. */
export const loadViejo = async (id: string) => (await ask(id)).viejo;

export const isSealed = ({ contributions }: Viejo) => contributions.some(({ message }) => message === null);

/**
 * Gets the messages once midnight has passed, without waiting for the page to ask for news, which is once a minute. All
 * the phones reach that second together, so each one waits a bit at random before asking, and longer after each failure.
 * `isLate` is for whoever arrives after the crowd.
 */
export function openMessages(id: string, onOpen: (viejo: Viejo) => void, isLate = false) {
  let wait = RETRY_MS;
  const open = async () => {
    const { viejo, status } = await ask(id);
    if (viejo && !isSealed(viejo)) return onOpen(viejo);
    if (status === NO_MORE_TODAY) wait = LONGEST_RETRY_MS;
    setTimeout(open, between(wait * 0.75, wait * 1.25));
    wait = Math.min(wait * 2, LONGEST_RETRY_MS);
  };
  setTimeout(open, isLate ? 0 : between(...FIRST_ASK));
}
