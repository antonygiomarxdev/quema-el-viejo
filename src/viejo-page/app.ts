import type { Contribution, Viejo } from "../contract";
import type { Scene } from "../landing/scene";
import type { Keys } from "./keys";

/** What the views on the page of a viejo share. */
export interface App {
  viejo: Viejo;
  keys: Keys;
  /** Null when the browser can't do 3D. Everything else has to work the same. */
  scene: Scene | null;
  /** Replaces the viejo, repaints every view and tells what is new. `mine` is what this phone just added. */
  update(viejo: Viejo, mine?: Contribution): void;
  /** What he has on now: everything, except what is still on its way to land on him. */
  worn(): Contribution[];
  /** Repaints him and every view. `landed` when something just reached him. */
  paint(landed?: boolean): void;
  /** Whether someone else added it and this phone hadn't shown it before. */
  isFresh(n: number): boolean;
  /** Asks the server if there is anything new. */
  refresh(): void;
  /** What someone just wrote leaves the field and rises. Missing without 3D or with less motion. */
  write?: (text: string, author: string, field: DOMRect) => void;
  /** Saves the new keys and repaints every view. */
  setKeys(keys: Keys): void;
}

/** A part of the page that repaints when something changes. */
export type View = { paint(landed?: boolean): void };

export const buildLink = ({ viejo, keys }: App) => `${location.origin}/v/${viejo.id}#build=${keys.build}`;
/** Whoever has it is in charge of the viejo. It carries the build link too, to go on building from another phone. */
export const privateLink = ({ viejo, keys }: App) =>
  `${location.origin}/v/${viejo.id}#owner=${keys.owner}${keys.build ? `&build=${keys.build}` : ""}`;
export const viewLink = ({ viejo }: App) => `${location.origin}/v/${viejo.id}`;
