import type { Viejo } from "../contract";
import type { Scene } from "../landing/scene";
import type { Keys } from "./keys";

/** What the views on the page of a viejo share. */
export interface App {
  viejo: Viejo;
  keys: Keys;
  /** Null when the browser can't do 3D. Everything else has to work the same. */
  scene: Scene | null;
  /** Replaces the viejo and repaints every view. */
  update(viejo: Viejo): void;
  /** Asks the server if there is anything new. */
  refresh(): void;
  /** Saves the new keys and repaints every view. */
  setKeys(keys: Keys): void;
}

/** A part of the page that repaints when something changes. */
export type View = { paint(): void };

export const buildLink = ({ viejo, keys }: App) => `${location.origin}/v/${viejo.id}#build=${keys.build}`;
export const viewLink = ({ viejo }: App) => `${location.origin}/v/${viejo.id}`;
